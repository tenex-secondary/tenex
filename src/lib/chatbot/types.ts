/**
 * Chatbot Core Types
 * 
 * Why separate types file?
 * - Single source of truth for all chat-related interfaces
 * - Enables type-safe communication between layers
 * - Makes refactoring and testing easier
 */

// ============================================================================
// MESSAGE TYPES
// ============================================================================

export type MessageRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  // Metadata for debugging and analytics
  metadata?: {
    tokensUsed?: number;
    latencyMs?: number;
    model?: string;
    isError?: boolean;
    isStreaming?: boolean;
  };
}

// ============================================================================
// MODE TYPES
// ============================================================================

/**
 * Why 3 modes?
 * - "edit": Building/configuring the bot, no chat interaction
 * - "preview": Testing the bot with temporary state (no persistence)
 * - "live": Production mode, real conversations, may persist
 */
export type ChatMode = 'edit' | 'preview' | 'live';

export interface ModeConfig {
  mode: ChatMode;
  // Preview can toggle between mock and real AI
  useMockResponses: boolean;
  // Custom system prompt override for preview mode
  systemPromptOverride?: string;
  // Whether to persist messages (only in live mode)
  persistMessages: boolean;
}

// ============================================================================
// CHAT STATE
// ============================================================================

export interface ChatState {
  messages: ChatMessage[];
  mode: ChatMode;
  config: ModeConfig;
  // Derived states
  isTyping: boolean;
  canSend: boolean;
  error: ChatError | null;
  // For auto-scroll coordination
  shouldScrollToBottom: boolean;
}

export interface ChatError {
  code: ChatErrorCode;
  message: string;
  timestamp: number;
  retryable: boolean;
}

export type ChatErrorCode = 
  | 'EMPTY_MESSAGE'
  | 'API_FAILURE'
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE'
  | 'UNKNOWN';

// ============================================================================
// API / AI ABSTRACTION TYPES
// ============================================================================

export interface AIRequestContext {
  messages: ChatMessage[];
  systemPrompt: string;
  mode: ChatMode;
  config: {
    maxTokens?: number;
    temperature?: number;
    timeout?: number;
  };
}

export interface AIResponse {
  content: string;
  tokensUsed?: number;
  model?: string;
  finishReason?: 'stop' | 'length' | 'error';
}

/**
 * Handler for receiving streamed tokens
 * Called for each token/chunk during streaming
 */
export type StreamHandler = (
  token: string, 
  accumulated: string, 
  done: boolean
) => void;

// ============================================================================
// ACTION TYPES (for state management)
// ============================================================================

export type ChatAction =
  | { type: 'SEND_MESSAGE'; payload: { content: string } }
  | { type: 'RECEIVE_MESSAGE'; payload: ChatMessage }
  | { type: 'UPDATE_STREAMING_MESSAGE'; payload: { id: string; content: string } }
  | { type: 'SET_TYPING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: ChatError | null }
  | { type: 'CLEAR_MESSAGES' }
  | { type: 'SWITCH_MODE'; payload: { mode: ChatMode; config?: Partial<ModeConfig> } }
  | { type: 'MARK_SCROLLED' }
  | { type: 'RESTORE_MESSAGES'; payload: ChatMessage[] };

// ============================================================================
// HOOK RETURN TYPES
// ============================================================================

export interface UseChatReturn {
  // State
  messages: ChatMessage[];
  isTyping: boolean;
  canSend: boolean;
  error: ChatError | null;
  shouldScrollToBottom: boolean;
  mode: ChatMode;
  
  // Actions
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
  switchMode: (mode: ChatMode, config?: Partial<ModeConfig>) => void;
  markScrolled: () => void;
  retry: () => Promise<void>;
}

export interface UseModeControllerReturn {
  currentMode: ChatMode;
  config: ModeConfig;
  enterPreview: (systemPromptOverride?: string, useMock?: boolean) => void;
  exitPreview: () => void;
  enterLive: () => void;
  toggleMockResponses: () => void;
}
