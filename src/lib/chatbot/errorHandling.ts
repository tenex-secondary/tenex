/**
 * Error Handling Layer
 * 
 * Centralized error handling for the chatbot system.
 * 
 * Why centralized:
 * - Consistent error messages across the system
 * - Single place to add logging/monitoring
 * - Retry logic in one place
 * - Error recovery strategies
 */

import { ChatError, ChatErrorCode, ChatMessage } from './types';
import { generateMessageId } from './chatState';

// ============================================================================
// ERROR CREATION HELPERS
// ============================================================================

/**
 * Create a typed chat error
 */
export const createChatError = (
  code: ChatErrorCode,
  message: string,
  retryable: boolean = false
): ChatError => ({
  code,
  message,
  timestamp: Date.now(),
  retryable,
});

/**
 * Map common error scenarios to ChatError
 */
export const categorizeError = (error: unknown): ChatError => {
  // Already a ChatError
  if (isChatError(error)) {
    return error;
  }

  // Standard Error objects
  if (error instanceof Error) {
    // Network errors
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      return createChatError(
        'NETWORK_ERROR',
        'Unable to connect. Please check your internet connection.',
        true
      );
    }

    // Abort/timeout
    if (error.name === 'AbortError') {
      return createChatError(
        'TIMEOUT',
        'Request timed out. The server may be busy.',
        true
      );
    }

    // API-like errors with status codes in message
    const statusMatch = error.message.match(/(\d{3})/);
    if (statusMatch) {
      const status = parseInt(statusMatch[1], 10);
      return mapHttpStatusToError(status, error.message);
    }

    // Generic error with message
    return createChatError('UNKNOWN', error.message, false);
  }

  // Fallback for non-Error throws
  return createChatError(
    'UNKNOWN',
    'An unexpected error occurred. Please try again.',
    false
  );
};

/**
 * Type guard for ChatError
 */
export const isChatError = (error: unknown): error is ChatError => {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    'timestamp' in error &&
    'retryable' in error
  );
};

/**
 * Map HTTP status codes to appropriate errors
 */
const mapHttpStatusToError = (status: number, originalMessage: string): ChatError => {
  switch (status) {
    case 400:
      return createChatError(
        'INVALID_RESPONSE',
        'Invalid request. Please try rephrasing your message.',
        false
      );
    case 401:
    case 403:
      return createChatError(
        'API_FAILURE',
        'Authentication failed. Please check your API configuration.',
        false
      );
    case 404:
      return createChatError(
        'API_FAILURE',
        'Service not found. Please check your configuration.',
        false
      );
    case 429:
      return createChatError(
        'RATE_LIMITED',
        'Rate limit exceeded. Please wait a moment before trying again.',
        true
      );
    case 500:
    case 502:
    case 503:
    case 504:
      return createChatError(
        'API_FAILURE',
        'Server error. The AI service may be temporarily unavailable.',
        true
      );
    default:
      return createChatError('API_FAILURE', originalMessage, status >= 500);
  }
};

// ============================================================================
// ERROR RECOVERY
// ============================================================================

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  baseDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
};

/**
 * Execute a function with retry logic
 * 
 * Why retry wrapper:
 * - Handles transient failures automatically
 * - Exponential backoff prevents overloading
 * - Centralized retry policy
 */
export const withRetry = async <T>(
  fn: () => Promise<T>,
  options?: Partial<RetryConfig>,
  onRetry?: (attempt: number, error: ChatError) => void
): Promise<T> => {
  const config = { ...DEFAULT_RETRY_CONFIG, ...options };
  let lastError: ChatError | null = null;

  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = categorizeError(error);

      // Don't retry non-retryable errors
      if (!lastError.retryable || attempt === config.maxAttempts) {
        throw lastError;
      }

      // Notify about retry
      onRetry?.(attempt, lastError);

      // Calculate delay with exponential backoff
      const delay = Math.min(
        config.baseDelayMs * Math.pow(config.backoffMultiplier, attempt - 1),
        config.maxDelayMs
      );

      // Add jitter to prevent thundering herd
      const jitter = delay * 0.2 * Math.random();
      await sleep(delay + jitter);
    }
  }

  throw lastError ?? createChatError('UNKNOWN', 'Retry failed', false);
};

/**
 * Sleep helper
 */
const sleep = (ms: number): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, ms));

// ============================================================================
// FALLBACK RESPONSES
// ============================================================================

/**
 * Fallback responses when all else fails
 * 
 * Why fallbacks:
 * - Better UX than showing raw error
 * - Maintains conversation flow
 * - Indicates problem without being harsh
 */
export const FALLBACK_RESPONSES: Record<ChatErrorCode, string> = {
  EMPTY_MESSAGE: "It looks like your message was empty. Please type something and try again.",
  API_FAILURE: "I'm having trouble connecting to my services right now. Please try again in a moment.",
  TIMEOUT: "That took longer than expected. Would you like to try again?",
  RATE_LIMITED: "I'm getting a lot of requests right now. Please wait a moment and try again.",
  NETWORK_ERROR: "I can't seem to connect. Please check your internet connection and try again.",
  INVALID_RESPONSE: "I received an unexpected response. Could you try rephrasing your question?",
  UNKNOWN: "Something went wrong on my end. Please try again.",
};

/**
 * Get appropriate fallback response for an error
 */
export const getFallbackResponse = (error: ChatError): string => {
  return FALLBACK_RESPONSES[error.code] ?? FALLBACK_RESPONSES.UNKNOWN;
};

/**
 * Create an error message object for display
 */
export const createErrorMessage = (error: ChatError): ChatMessage => ({
  id: generateMessageId(),
  role: 'assistant',
  content: getFallbackResponse(error),
  timestamp: Date.now(),
  metadata: {
    isError: true,
  },
});

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validate message before sending
 * Returns error if invalid, null if valid
 */
export const validateMessage = (content: string): ChatError | null => {
  const trimmed = content.trim();

  if (!trimmed) {
    return createChatError(
      'EMPTY_MESSAGE',
      'Message cannot be empty',
      false
    );
  }

  // Optional: Add more validations
  // - Max length
  // - Forbidden content
  // - Rate limiting check

  return null;
};

/**
 * Validate API configuration
 */
export const validateApiConfig = (config: {
  apiUrl?: string;
  apiKey?: string;
}): ChatError | null => {
  if (!config.apiUrl) {
    return createChatError(
      'API_FAILURE',
      'API URL not configured',
      false
    );
  }

  if (!config.apiKey) {
    return createChatError(
      'API_FAILURE',
      'API key not configured',
      false
    );
  }

  return null;
};

// ============================================================================
// ERROR REPORTING
// ============================================================================

/**
 * Error reporter interface for monitoring/logging
 */
export interface ErrorReporter {
  report(error: ChatError, context?: Record<string, unknown>): void;
}

/**
 * Console error reporter (default)
 */
export const consoleErrorReporter: ErrorReporter = {
  report(error, context) {
    console.error('[Chatbot Error]', {
      code: error.code,
      message: error.message,
      retryable: error.retryable,
      timestamp: new Date(error.timestamp).toISOString(),
      ...context,
    });
  },
};

/**
 * No-op reporter for production where you might send to external service
 */
export const noopErrorReporter: ErrorReporter = {
  report() {
    // Intentionally empty - replace with external service integration
  },
};

/**
 * Report error with optional context
 */
export const reportError = (
  error: ChatError,
  reporter: ErrorReporter = consoleErrorReporter,
  context?: Record<string, unknown>
): void => {
  reporter.report(error, context);
};

// ============================================================================
// ERROR BOUNDARY HELPERS
// ============================================================================

/**
 * Check if error is recoverable and suggest action
 */
export interface RecoveryAction {
  label: string;
  action: 'retry' | 'refresh' | 'configure' | 'wait' | 'none';
  waitMs?: number;
}

export const getRecoveryAction = (error: ChatError): RecoveryAction => {
  switch (error.code) {
    case 'EMPTY_MESSAGE':
      return { label: 'Type a message', action: 'none' };
    
    case 'TIMEOUT':
    case 'NETWORK_ERROR':
      return { label: 'Retry', action: 'retry' };
    
    case 'RATE_LIMITED':
      return { label: 'Wait and retry', action: 'wait', waitMs: 5000 };
    
    case 'API_FAILURE':
      if (error.retryable) {
        return { label: 'Retry', action: 'retry' };
      }
      return { label: 'Check configuration', action: 'configure' };
    
    case 'INVALID_RESPONSE':
      return { label: 'Try again', action: 'retry' };
    
    default:
      return { label: 'Refresh page', action: 'refresh' };
  }
};
