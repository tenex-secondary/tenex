/**
 * Chat Engine - Main Orchestrator
 * 
 * Coordinates all chatbot subsystems:
 * - State management
 * - Mode control
 * - Response generation
 * - Streaming
 * - Error handling
 * 
 * Why an orchestrator:
 * - Single entry point for all chat operations
 * - Coordinates async flows correctly
 * - Manages lifecycle of streaming, retries, etc.
 * - Keeps individual modules focused and testable
 */

import {
  ChatState,
  ChatMessage,
  ChatAction,
  ChatMode,
  ModeConfig,
  ChatError,
  UseChatReturn,
  StreamHandler,
} from './types';
import {
  chatReducer,
  createInitialState,
  generateMessageId,
  selectLastUserMessage,
} from './chatState';
import {
  generateReply,
  createResponseGenerator,
} from './responseGenerator';
import {
  ModeController,
  createModeController,
} from './modeController';
import {
  StreamSimulator,
  StreamBuffer,
  TypingIndicatorController,
  AutoScrollController,
  createStreamSimulator,
  createStreamBuffer,
  createTypingIndicator,
  createAutoScrollController,
} from './streamingUtils';
import {
  validateMessage,
  categorizeError,
  withRetry,
  createErrorMessage,
  reportError,
  consoleErrorReporter,
  getRecoveryAction,
} from './errorHandling';

// ============================================================================
// ENGINE CONFIGURATION
// ============================================================================

export interface ChatEngineConfig {
  // Default system prompt for the bot
  systemPrompt: string;
  // API configuration for live mode
  apiConfig?: {
    apiUrl: string;
    apiKey: string;
    model: string;
    timeout?: number;
  };
  // Initial mode
  initialMode?: ChatMode;
  // Enable streaming (if API supports it)
  enableStreaming?: boolean;
  // Simulate streaming for non-streaming APIs
  simulateStreaming?: boolean;
  // Max retries for failed requests
  maxRetries?: number;
  // Callback when messages change (for persistence)
  onMessagesChange?: (messages: ChatMessage[]) => void;
  // Callback for auto-scroll
  onScrollNeeded?: () => void;
}

// ============================================================================
// CHAT ENGINE CLASS
// ============================================================================

export class ChatEngine {
  private state: ChatState;
  private config: ChatEngineConfig;
  private modeController: ModeController;
  private streamSimulator: StreamSimulator;
  private typingIndicator: TypingIndicatorController;
  private autoScrollController: AutoScrollController;
  private currentStreamBuffer: StreamBuffer | null = null;
  private abortController: AbortController | null = null;
  private listeners: Set<(state: ChatState) => void> = new Set();

  constructor(config: ChatEngineConfig) {
    this.config = config;
    
    // Initialize state
    this.state = createInitialState(config.initialMode ?? 'edit');
    
    // Initialize controllers
    this.modeController = createModeController(
      this.state.mode,
      this.dispatch.bind(this)
    );
    
    this.streamSimulator = createStreamSimulator();
    
    this.typingIndicator = createTypingIndicator(
      (isTyping) => this.dispatch({ type: 'SET_TYPING', payload: isTyping })
    );
    
    this.autoScrollController = createAutoScrollController(
      () => config.onScrollNeeded?.()
    );
  }

  // ==========================================================================
  // STATE MANAGEMENT
  // ==========================================================================

  /**
   * Dispatch action to update state
   */
  private dispatch(action: ChatAction): void {
    const prevState = this.state;
    this.state = chatReducer(this.state, action);
    
    // Notify listeners
    if (this.state !== prevState) {
      this.notifyListeners();
    }
    
    // Trigger persistence callback if messages changed
    if (
      action.type === 'SEND_MESSAGE' ||
      action.type === 'RECEIVE_MESSAGE' ||
      action.type === 'CLEAR_MESSAGES'
    ) {
      this.config.onMessagesChange?.(this.state.messages);
    }
  }

  /**
   * Subscribe to state changes
   */
  subscribe(listener: (state: ChatState) => void): () => void {
    this.listeners.add(listener);
    // Return unsubscribe function
    return () => this.listeners.delete(listener);
  }

  /**
   * Notify all listeners of state change
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.state));
  }

  /**
   * Get current state (snapshot)
   */
  getState(): ChatState {
    return { ...this.state };
  }

  // ==========================================================================
  // MAIN CHAT OPERATIONS
  // ==========================================================================

  /**
   * Send a message and get AI response
   * 
   * This is the main entry point for chat interactions
   */
  async sendMessage(content: string): Promise<void> {
    // Validate message
    const validationError = validateMessage(content);
    if (validationError) {
      this.dispatch({ type: 'SET_ERROR', payload: validationError });
      return;
    }

    // Check if we can send
    if (!this.state.canSend || this.state.isTyping) {
      return;
    }

    // Check mode allows sending
    if (!this.modeController.canSendMessages()) {
      this.dispatch({
        type: 'SET_ERROR',
        payload: {
          code: 'UNKNOWN',
          message: 'Cannot send messages in edit mode',
          timestamp: Date.now(),
          retryable: false,
        },
      });
      return;
    }

    // Dispatch send action (adds user message, sets typing)
    this.dispatch({ type: 'SEND_MESSAGE', payload: { content } });

    // Generate response
    await this.generateAndReceiveResponse();
  }

  /**
   * Generate AI response for the current conversation
   */
  private async generateAndReceiveResponse(): Promise<void> {
    const messageId = generateMessageId();
    
    // Setup abort controller for cancellation
    this.abortController = new AbortController();
    
    // Show typing indicator
    this.typingIndicator.show();

    try {
      const systemPrompt = this.modeController.getEffectiveSystemPrompt(
        this.config.systemPrompt
      );

      const shouldStream = 
        (this.config.enableStreaming || this.config.simulateStreaming) &&
        !this.state.config.useMockResponses;

      if (shouldStream) {
        await this.handleStreamingResponse(messageId, systemPrompt);
      } else {
        await this.handleNonStreamingResponse(messageId, systemPrompt);
      }
    } catch (error) {
      await this.handleResponseError(error);
    } finally {
      this.typingIndicator.hideImmediately();
      this.abortController = null;
    }
  }

  /**
   * Handle streaming response
   */
  private async handleStreamingResponse(
    messageId: string,
    systemPrompt: string
  ): Promise<void> {
    // Create buffer for batching UI updates
    this.currentStreamBuffer = createStreamBuffer(
      (token, accumulated, done) => {
        this.dispatch({
          type: 'UPDATE_STREAMING_MESSAGE',
          payload: { id: messageId, content: accumulated },
        });
        
        if (done) {
          this.autoScrollController.onStreamComplete();
        } else {
          this.autoScrollController.onContentUpdate(accumulated.length);
        }
      }
    );

    const onToken: StreamHandler = (token, accumulated, done) => {
      this.currentStreamBuffer?.push(token, done);
    };

    const response = await withRetry(
      async () => generateReply(
        this.state.messages,
        this.state.mode,
        {
          systemPrompt,
          useMockResponses: this.state.config.useMockResponses,
          apiConfig: this.config.apiConfig,
        },
        onToken
      ),
      { maxAttempts: this.config.maxRetries ?? 2 }
    );

    // Finalize message
    const assistantMessage: ChatMessage = {
      id: messageId,
      role: 'assistant',
      content: response.content,
      timestamp: Date.now(),
      metadata: {
        tokensUsed: response.tokensUsed,
        model: response.model,
      },
    };

    this.dispatch({ type: 'RECEIVE_MESSAGE', payload: assistantMessage });
    this.currentStreamBuffer = null;
  }

  /**
   * Handle non-streaming response (with optional simulation)
   */
  private async handleNonStreamingResponse(
    messageId: string,
    systemPrompt: string
  ): Promise<void> {
    const response = await withRetry(
      async () => generateReply(
        this.state.messages,
        this.state.mode,
        {
          systemPrompt,
          useMockResponses: this.state.config.useMockResponses,
          apiConfig: this.config.apiConfig,
        }
      ),
      { maxAttempts: this.config.maxRetries ?? 2 }
    );

    // Simulate streaming if enabled
    if (this.config.simulateStreaming) {
      await this.simulateStreamingDisplay(messageId, response.content);
    }

    const assistantMessage: ChatMessage = {
      id: messageId,
      role: 'assistant',
      content: response.content,
      timestamp: Date.now(),
      metadata: {
        tokensUsed: response.tokensUsed,
        model: response.model,
      },
    };

    this.dispatch({ type: 'RECEIVE_MESSAGE', payload: assistantMessage });
  }

  /**
   * Simulate streaming display for non-streaming APIs
   */
  private async simulateStreamingDisplay(
    messageId: string,
    content: string
  ): Promise<void> {
    this.streamSimulator.reset();
    
    await this.streamSimulator.simulateStream(
      content,
      (token, accumulated, done) => {
        this.dispatch({
          type: 'UPDATE_STREAMING_MESSAGE',
          payload: { id: messageId, content: accumulated },
        });
        
        if (done) {
          this.autoScrollController.onStreamComplete();
        } else {
          this.autoScrollController.onContentUpdate(accumulated.length);
        }
      },
      { chunkStrategy: 'word', tokenDelayMs: 25 }
    );
  }

  /**
   * Handle response generation errors
   */
  private async handleResponseError(error: unknown): Promise<void> {
    const chatError = categorizeError(error);
    
    // Report for monitoring
    reportError(chatError, consoleErrorReporter, {
      mode: this.state.mode,
      messageCount: this.state.messages.length,
    });

    // Set error state
    this.dispatch({ type: 'SET_ERROR', payload: chatError });

    // Add error message to chat for better UX
    const errorMessage = createErrorMessage(chatError);
    this.dispatch({ type: 'RECEIVE_MESSAGE', payload: errorMessage });
  }

  /**
   * Retry last failed message
   */
  async retry(): Promise<void> {
    const lastUserMessage = selectLastUserMessage(this.state);
    
    if (!lastUserMessage || !this.state.error?.retryable) {
      return;
    }

    // Clear error
    this.dispatch({ type: 'SET_ERROR', payload: null });
    
    // Regenerate response
    await this.generateAndReceiveResponse();
  }

  /**
   * Cancel ongoing response generation
   */
  cancel(): void {
    this.abortController?.abort();
    this.streamSimulator.abort();
    this.currentStreamBuffer?.flush();
    this.currentStreamBuffer = null;
    this.typingIndicator.hideImmediately();
    
    this.dispatch({ type: 'SET_TYPING', payload: false });
  }

  // ==========================================================================
  // MODE OPERATIONS
  // ==========================================================================

  /**
   * Enter preview mode
   */
  enterPreview(systemPromptOverride?: string, useMock: boolean = true): void {
    this.modeController.enterPreview(
      systemPromptOverride,
      useMock,
      this.state.messages
    );
  }

  /**
   * Exit preview mode
   */
  exitPreview(returnTo: ChatMode = 'edit'): void {
    this.modeController.exitPreview(returnTo);
  }

  /**
   * Enter live mode
   */
  enterLive(): void {
    this.modeController.enterLive();
  }

  /**
   * Return to edit mode
   */
  enterEdit(): void {
    this.modeController.enterEdit();
  }

  /**
   * Toggle mock responses in preview
   */
  toggleMockResponses(): void {
    this.modeController.toggleMockResponses();
  }

  // ==========================================================================
  // MESSAGE OPERATIONS
  // ==========================================================================

  /**
   * Clear all messages
   */
  clearMessages(): void {
    this.dispatch({ type: 'CLEAR_MESSAGES' });
    this.autoScrollController.reset();
  }

  /**
   * Mark scroll as handled
   */
  markScrolled(): void {
    this.dispatch({ type: 'MARK_SCROLLED' });
  }

  /**
   * Handle user scroll event
   */
  handleUserScroll(scrollTop: number, scrollHeight: number, clientHeight: number): void {
    this.autoScrollController.onUserScroll(scrollTop, scrollHeight, clientHeight);
  }

  /**
   * Re-enable auto scroll
   */
  enableAutoScroll(): void {
    this.autoScrollController.enableAutoScroll();
  }

  // ==========================================================================
  // CLEANUP
  // ==========================================================================

  /**
   * Dispose engine resources
   */
  dispose(): void {
    this.cancel();
    this.typingIndicator.dispose();
    this.listeners.clear();
  }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * Create a chat engine instance
 */
export const createChatEngine = (config: ChatEngineConfig): ChatEngine => {
  return new ChatEngine(config);
};

// ============================================================================
// CONVENIENCE EXPORTS
// ============================================================================

/**
 * Get hook-friendly interface from engine
 */
export const getHookInterface = (engine: ChatEngine): UseChatReturn => {
  const state = engine.getState();
  
  return {
    // State
    messages: state.messages,
    isTyping: state.isTyping,
    canSend: state.canSend && state.mode !== 'edit',
    error: state.error,
    shouldScrollToBottom: state.shouldScrollToBottom,
    mode: state.mode,
    
    // Actions
    sendMessage: (content: string) => engine.sendMessage(content),
    clearMessages: () => engine.clearMessages(),
    switchMode: (mode: ChatMode, config?: Partial<ModeConfig>) => {
      switch (mode) {
        case 'preview':
          engine.enterPreview(config?.systemPromptOverride, config?.useMockResponses);
          break;
        case 'live':
          engine.enterLive();
          break;
        case 'edit':
        default:
          engine.enterEdit();
          break;
      }
    },
    markScrolled: () => engine.markScrolled(),
    retry: () => engine.retry(),
  };
};
