/**
 * Chat State Management
 * 
 * Why a reducer pattern?
 * - Predictable state transitions (critical for debugging chat issues)
 * - Easy to test each action independently
 * - Centralizes all state mutation logic
 * - Works with React's useReducer or any state management library
 */

import {
  ChatState,
  ChatAction,
  ChatMessage,
  ChatError,
  ModeConfig,
  ChatMode,
} from './types';

// ============================================================================
// INITIAL STATE FACTORY
// ============================================================================

/**
 * Creates initial state based on mode
 * Why a factory? Different modes need different default configs
 */
export const createInitialState = (mode: ChatMode = 'edit'): ChatState => ({
  messages: [],
  mode,
  config: createDefaultConfig(mode),
  isTyping: false,
  canSend: true,
  error: null,
  shouldScrollToBottom: false,
});

export const createDefaultConfig = (mode: ChatMode): ModeConfig => {
  switch (mode) {
    case 'edit':
      return {
        mode: 'edit',
        useMockResponses: true,
        persistMessages: false,
      };
    case 'preview':
      // Preview defaults to mock for fast iteration
      return {
        mode: 'preview',
        useMockResponses: true,
        persistMessages: false,
        systemPromptOverride: undefined,
      };
    case 'live':
      // Live mode uses real AI and can persist
      return {
        mode: 'live',
        useMockResponses: false,
        persistMessages: true,
      };
    default:
      return {
        mode: 'edit',
        useMockResponses: true,
        persistMessages: false,
      };
  }
};

// ============================================================================
// REDUCER
// ============================================================================

export const chatReducer = (state: ChatState, action: ChatAction): ChatState => {
  switch (action.type) {
    /**
     * SEND_MESSAGE
     * Why we derive canSend here:
     * - Prevents race conditions where user spams send button
     * - Single source of truth for "can I send?" logic
     */
    case 'SEND_MESSAGE': {
      // Guard: Don't allow sending while typing or with empty content
      if (!state.canSend || state.isTyping) {
        return state;
      }
      
      const content = action.payload.content.trim();
      if (!content) {
        return {
          ...state,
          error: {
            code: 'EMPTY_MESSAGE',
            message: 'Cannot send empty message',
            timestamp: Date.now(),
            retryable: false,
          },
        };
      }

      const userMessage: ChatMessage = {
        id: generateMessageId(),
        role: 'user',
        content,
        timestamp: Date.now(),
      };

      return {
        ...state,
        messages: [...state.messages, userMessage],
        isTyping: true,       // Assistant will start typing
        canSend: false,       // Block further sends until response received
        error: null,          // Clear any previous errors
        shouldScrollToBottom: true,
      };
    }

    /**
     * RECEIVE_MESSAGE
     * Why separate from streaming update:
     * - Final message might need different handling (analytics, persistence)
     * - Clear distinction between "receiving" and "updating partial"
     */
    case 'RECEIVE_MESSAGE': {
      // If this is replacing a streaming message, filter it out first
      const existingIndex = state.messages.findIndex(
        m => m.id === action.payload.id && m.metadata?.isStreaming
      );
      
      let messages: ChatMessage[];
      if (existingIndex >= 0) {
        // Replace streaming message with final version
        messages = [
          ...state.messages.slice(0, existingIndex),
          { ...action.payload, metadata: { ...action.payload.metadata, isStreaming: false } },
          ...state.messages.slice(existingIndex + 1),
        ];
      } else {
        // New message
        messages = [...state.messages, action.payload];
      }

      return {
        ...state,
        messages,
        isTyping: false,
        canSend: true,
        shouldScrollToBottom: true,
      };
    }

    /**
     * UPDATE_STREAMING_MESSAGE
     * Why streaming needs special handling:
     * - Partial content shouldn't trigger full re-renders
     * - We need to track which message is being streamed
     * - Scroll should only trigger on significant content changes
     */
    case 'UPDATE_STREAMING_MESSAGE': {
      const { id, content } = action.payload;
      
      const messageIndex = state.messages.findIndex(m => m.id === id);
      
      if (messageIndex < 0) {
        // Create new streaming message if doesn't exist
        const streamingMessage: ChatMessage = {
          id,
          role: 'assistant',
          content,
          timestamp: Date.now(),
          metadata: { isStreaming: true },
        };
        return {
          ...state,
          messages: [...state.messages, streamingMessage],
          shouldScrollToBottom: true,
        };
      }

      // Update existing streaming message
      const updatedMessages = [...state.messages];
      updatedMessages[messageIndex] = {
        ...updatedMessages[messageIndex],
        content,
      };

      return {
        ...state,
        messages: updatedMessages,
        // Only scroll if content grew significantly (prevents jitter)
        shouldScrollToBottom: content.length % 50 === 0 || content.length < 50,
      };
    }

    case 'SET_TYPING': {
      return {
        ...state,
        isTyping: action.payload,
        canSend: !action.payload, // Can send when not typing
      };
    }

    case 'SET_ERROR': {
      return {
        ...state,
        error: action.payload,
        isTyping: false,
        canSend: true, // Allow retry
      };
    }

    case 'CLEAR_MESSAGES': {
      return {
        ...state,
        messages: [],
        error: null,
        isTyping: false,
        canSend: true,
        shouldScrollToBottom: false,
      };
    }

    /**
     * SWITCH_MODE
     * Why mode switch is its own action:
     * - May need to clear/restore messages
     * - Config changes should be atomic with mode change
     * - Preview entry/exit has specific requirements
     */
    case 'SWITCH_MODE': {
      const { mode, config } = action.payload;
      const newConfig: ModeConfig = {
        ...createDefaultConfig(mode),
        ...config,
        mode, // Ensure mode in config matches
      };

      // When entering preview, always start fresh
      const shouldClearMessages = mode === 'preview';

      return {
        ...state,
        mode,
        config: newConfig,
        messages: shouldClearMessages ? [] : state.messages,
        error: null,
        isTyping: false,
        canSend: true,
        shouldScrollToBottom: false,
      };
    }

    /**
     * MARK_SCROLLED
     * Why explicit scroll tracking:
     * - UI needs to know when to animate scroll
     * - Prevents infinite scroll loops
     * - Allows user to scroll up without being forced back down
     */
    case 'MARK_SCROLLED': {
      return {
        ...state,
        shouldScrollToBottom: false,
      };
    }

    /**
     * RESTORE_MESSAGES
     * Why restore separately:
     * - Needed when exiting modes
     * - Allows loading persisted conversations
     * - Clear separation from receiving new messages
     */
    case 'RESTORE_MESSAGES': {
      return {
        ...state,
        messages: action.payload,
        shouldScrollToBottom: true,
      };
    }

    default:
      return state;
  }
};

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Generates unique message ID
 * Why this format: 
 * - Timestamp prefix allows chronological sorting
 * - Random suffix prevents collisions in same millisecond
 * - Prefix indicates message type for debugging
 */
export const generateMessageId = (): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 9);
  return `msg_${timestamp}_${random}`;
};

/**
 * Selectors - derive computed state
 * Why selectors:
 * - Memoization-friendly
 * - Keeps reducer pure
 * - Reusable across components
 */
export const selectLastMessage = (state: ChatState): ChatMessage | null => {
  return state.messages[state.messages.length - 1] ?? null;
};

export const selectLastUserMessage = (state: ChatState): ChatMessage | null => {
  for (let i = state.messages.length - 1; i >= 0; i--) {
    if (state.messages[i].role === 'user') {
      return state.messages[i];
    }
  }
  return null;
};

export const selectMessageCount = (state: ChatState): number => {
  return state.messages.length;
};

export const selectIsInPreview = (state: ChatState): boolean => {
  return state.mode === 'preview';
};

export const selectCanSendMessage = (state: ChatState): boolean => {
  return state.canSend && !state.isTyping && state.mode !== 'edit';
};
