/**
 * Chatbot Logic Module
 * 
 * This module provides the complete logic layer for a Lovable-style chatbot.
 * 
 * Architecture Overview:
 * =====================
 * 
 * ┌─────────────────────────────────────────────────────────────────┐
 * │                         useChatbot Hook                          │
 * │  (React integration - state subscription, stable callbacks)      │
 * └────────────────────────────────┬────────────────────────────────┘
 *                                  │
 * ┌────────────────────────────────▼────────────────────────────────┐
 * │                         ChatEngine                               │
 * │  (Orchestrator - coordinates all subsystems)                     │
 * └───────┬───────────────┬───────────────┬───────────────┬─────────┘
 *         │               │               │               │
 * ┌───────▼─────┐ ┌───────▼─────┐ ┌───────▼─────┐ ┌───────▼─────┐
 * │ chatState   │ │ modeCtrl    │ │ respGen     │ │ streamUtils │
 * │ (reducer)   │ │ (modes)     │ │ (AI calls)  │ │ (streaming) │
 * └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘
 *                                        │
 *                               ┌────────▼────────┐
 *                               │  errorHandling  │
 *                               │  (errors/retry) │
 *                               └─────────────────┘
 * 
 * 
 * Key Design Decisions:
 * ====================
 * 
 * 1. Reducer-based State Management
 *    - Predictable state transitions
 *    - Easy to test and debug
 *    - Works with React's useReducer or any state lib
 * 
 * 2. Mode Controller Pattern
 *    - Clean separation of mode logic
 *    - Preview mode for testing without persistence
 *    - Live mode for production
 * 
 * 3. Response Generator Abstraction
 *    - Swappable backends (mock, real AI, different providers)
 *    - Mode-aware response handling
 *    - Supports both streaming and non-streaming
 * 
 * 4. Streaming First
 *    - Better UX with token-by-token delivery
 *    - Simulation available when real streaming unavailable
 *    - Buffered updates for performance
 * 
 * 5. Centralized Error Handling
 *    - Consistent error messages
 *    - Retry with exponential backoff
 *    - Fallback responses for graceful degradation
 * 
 * 
 * Usage Example:
 * =============
 * 
 * ```tsx
 * import { useChatbot } from '@/lib/chatbot';
 * 
 * function ChatComponent() {
 *   const {
 *     messages,
 *     isTyping,
 *     canSend,
 *     error,
 *     sendMessage,
 *     clearMessages,
 *     modeController,
 *   } = useChatbot({
 *     systemPrompt: 'You are a helpful assistant.',
 *     apiConfig: {
 *       apiUrl: 'https://api.groq.com/openai/v1/chat/completions',
 *       apiKey: 'your-api-key',
 *       model: 'llama-3.3-70b-versatile',
 *     },
 *     initialMode: 'preview',
 *     simulateStreaming: true,
 *   });
 * 
 *   // Enter preview mode with custom prompt
 *   const handleTestBot = () => {
 *     modeController.enterPreview('Custom system prompt', true);
 *   };
 * 
 *   // Send message
 *   const handleSend = async (text: string) => {
 *     await sendMessage(text);
 *   };
 * 
 *   // ... render UI with messages, isTyping, etc.
 * }
 * ```
 */

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type {
  // Message types
  MessageRole,
  ChatMessage,
  
  // Mode types
  ChatMode,
  ModeConfig,
  
  // State types
  ChatState,
  ChatError,
  ChatErrorCode,
  ChatAction,
  
  // AI types
  AIRequestContext,
  AIResponse,
  StreamHandler,
  
  // Hook return types
  UseChatReturn,
  UseModeControllerReturn,
} from './types';

// ============================================================================
// STATE MANAGEMENT EXPORTS
// ============================================================================

export {
  chatReducer,
  createInitialState,
  createDefaultConfig,
  generateMessageId,
  // Selectors
  selectLastMessage,
  selectLastUserMessage,
  selectMessageCount,
  selectIsInPreview,
  selectCanSendMessage,
} from './chatState';

// ============================================================================
// RESPONSE GENERATION EXPORTS
// ============================================================================

export {
  // Generator classes
  MockResponseGenerator,
  APIResponseGenerator,
  // Factory
  createResponseGenerator,
  // Main function
  generateReply,
} from './responseGenerator';

export type { ResponseGenerator } from './responseGenerator';

// ============================================================================
// MODE CONTROLLER EXPORTS
// ============================================================================

export {
  ModeController,
  createModeController,
  getTransitionRules,
} from './modeController';

// ============================================================================
// STREAMING EXPORTS
// ============================================================================

export {
  // Classes
  StreamSimulator,
  StreamBuffer,
  TypingIndicatorController,
  AutoScrollController,
  // Factories
  createStreamSimulator,
  createStreamBuffer,
  createTypingIndicator,
  createAutoScrollController,
} from './streamingUtils';

// ============================================================================
// ERROR HANDLING EXPORTS
// ============================================================================

export {
  // Error creation
  createChatError,
  categorizeError,
  isChatError,
  // Recovery
  withRetry,
  getRecoveryAction,
  // Fallbacks
  FALLBACK_RESPONSES,
  getFallbackResponse,
  createErrorMessage,
  // Validation
  validateMessage,
  validateApiConfig,
  // Reporting
  consoleErrorReporter,
  noopErrorReporter,
  reportError,
} from './errorHandling';

export type {
  RetryConfig,
  ErrorReporter,
  RecoveryAction,
} from './errorHandling';

// ============================================================================
// ENGINE EXPORTS
// ============================================================================

export {
  ChatEngine,
  createChatEngine,
  getHookInterface,
} from './chatEngine';

export type { ChatEngineConfig } from './chatEngine';

// ============================================================================
// HOOK EXPORTS
// ============================================================================

export {
  // Main hook
  useChatbot,
  // Companion hooks
  useChatMode,
  useChatMessages,
  useChatAutoScroll,
  useChatInput,
} from './useChatbot';

export type {
  UseChatbotOptions,
  UseChatbotReturn,
} from './useChatbot';
