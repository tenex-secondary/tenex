/**
 * AI Response Generation Abstraction
 * 
 * Why abstract this layer?
 * - Swappable backends (mock, real API, different providers)
 * - Testable without hitting actual APIs
 * - Mode-aware response handling in one place
 * - Clean separation between "how to get response" and "what to do with it"
 */

import {
  ChatMessage,
  ChatMode,
  AIRequestContext,
  AIResponse,
  StreamHandler,
  ChatError,
  ChatErrorCode,
} from './types';

// ============================================================================
// RESPONSE GENERATOR INTERFACE
// ============================================================================

/**
 * Core abstraction for response generation
 * Any AI provider or mock must implement this interface
 */
export interface ResponseGenerator {
  generate(context: AIRequestContext): Promise<AIResponse>;
  generateStream?(context: AIRequestContext, onToken: StreamHandler): Promise<AIResponse>;
  isAvailable(): boolean;
}

// ============================================================================
// MOCK RESPONSE GENERATOR
// ============================================================================

/**
 * Mock generator for preview mode
 * Why mock responses:
 * - Fast iteration during bot development
 * - No API costs during preview
 * - Predictable behavior for testing
 * - Works offline
 */
export class MockResponseGenerator implements ResponseGenerator {
  private mockResponses: string[];
  private responseIndex: number = 0;
  private typingDelayMs: number;

  constructor(options?: { responses?: string[]; typingDelayMs?: number }) {
    this.mockResponses = options?.responses ?? DEFAULT_MOCK_RESPONSES;
    this.typingDelayMs = options?.typingDelayMs ?? 1000;
  }

  async generate(context: AIRequestContext): Promise<AIResponse> {
    // Simulate network delay
    await this.simulateDelay(this.typingDelayMs);

    const response = this.getNextResponse(context);
    return {
      content: response,
      tokensUsed: Math.floor(response.length / 4), // Rough token estimate
      model: 'mock-model',
      finishReason: 'stop',
    };
  }

  async generateStream(
    context: AIRequestContext,
    onToken: StreamHandler
  ): Promise<AIResponse> {
    const fullResponse = this.getNextResponse(context);
    const words = fullResponse.split(' ');
    let accumulated = '';

    for (let i = 0; i < words.length; i++) {
      // Simulate token-by-token streaming
      await this.simulateDelay(50 + Math.random() * 50);
      
      const token = (i === 0 ? '' : ' ') + words[i];
      accumulated += token;
      
      onToken(token, accumulated, i === words.length - 1);
    }

    return {
      content: fullResponse,
      tokensUsed: Math.floor(fullResponse.length / 4),
      model: 'mock-model',
      finishReason: 'stop',
    };
  }

  isAvailable(): boolean {
    return true; // Mock is always available
  }

  private getNextResponse(context: AIRequestContext): string {
    // Could make responses context-aware, but keeping simple for now
    const lastUserMessage = context.messages
      .filter(m => m.role === 'user')
      .pop()?.content ?? '';

    // Simple pattern matching for slightly smarter mocks
    if (lastUserMessage.toLowerCase().includes('hello') ||
        lastUserMessage.toLowerCase().includes('hi')) {
      return "Hello! I'm here to help. What would you like to know?";
    }

    if (lastUserMessage.toLowerCase().includes('help')) {
      return "Of course! I can help you with various tasks. Just tell me what you need assistance with.";
    }

    // Cycle through default responses
    const response = this.mockResponses[this.responseIndex];
    this.responseIndex = (this.responseIndex + 1) % this.mockResponses.length;
    return response;
  }

  private simulateDelay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

const DEFAULT_MOCK_RESPONSES = [
  "I understand. Let me help you with that.",
  "That's a great question! Here's what I think...",
  "I'd be happy to assist. Based on what you've told me, I suggest...",
  "Thanks for sharing. Let me provide some insights.",
  "Interesting point! Here's my perspective on this.",
];

// ============================================================================
// REAL API RESPONSE GENERATOR
// ============================================================================

/**
 * Real API generator for live mode
 * Why separate class:
 * - Different error handling than mock
 * - Configurable endpoints/credentials
 * - May need retry logic
 */
export class APIResponseGenerator implements ResponseGenerator {
  private apiUrl: string;
  private apiKey: string;
  private model: string;
  private timeout: number;

  constructor(options: {
    apiUrl: string;
    apiKey: string;
    model: string;
    timeout?: number;
  }) {
    this.apiUrl = options.apiUrl;
    this.apiKey = options.apiKey;
    this.model = options.model;
    this.timeout = options.timeout ?? 30000;
  }

  async generate(context: AIRequestContext): Promise<AIResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(this.buildRequestBody(context)),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw await this.handleAPIError(response);
      }

      const data = await response.json();
      return this.parseResponse(data);
    } catch (err) {
      clearTimeout(timeoutId);
      throw this.normalizeError(err);
    }
  }

  /**
   * Stream generation with token-by-token delivery
   * Why stream:
   * - Better UX (user sees response building)
   * - Lower perceived latency
   * - Can cancel mid-stream
   */
  async generateStream(
    context: AIRequestContext,
    onToken: StreamHandler
  ): Promise<AIResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          ...this.buildRequestBody(context),
          stream: true,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw await this.handleAPIError(response);
      }

      // Process SSE stream
      return await this.processStream(response, onToken);
    } catch (err) {
      clearTimeout(timeoutId);
      throw this.normalizeError(err);
    }
  }

  isAvailable(): boolean {
    return !!(this.apiUrl && this.apiKey);
  }

  private buildRequestBody(context: AIRequestContext) {
    const messages = [
      { role: 'system', content: context.systemPrompt },
      ...context.messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
    ];

    return {
      model: this.model,
      messages,
      temperature: context.config.temperature ?? 0.7,
      max_tokens: context.config.maxTokens ?? 4096,
      stream: false,
    };
  }

  private parseResponse(data: any): AIResponse {
    return {
      content: data.choices?.[0]?.message?.content ?? 'No response received.',
      tokensUsed: data.usage?.total_tokens,
      model: data.model,
      finishReason: data.choices?.[0]?.finish_reason ?? 'stop',
    };
  }

  private async processStream(
    response: Response,
    onToken: StreamHandler
  ): Promise<AIResponse> {
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let accumulated = '';
    let tokensUsed = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          onToken('', accumulated, true);
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter(line => line.trim() !== '');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              const token = parsed.choices?.[0]?.delta?.content ?? '';
              
              if (token) {
                accumulated += token;
                onToken(token, accumulated, false);
              }

              // Track usage if provided
              if (parsed.usage?.total_tokens) {
                tokensUsed = parsed.usage.total_tokens;
              }
            } catch {
              // Skip malformed chunks
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return {
      content: accumulated,
      tokensUsed: tokensUsed || Math.floor(accumulated.length / 4),
      model: this.model,
      finishReason: 'stop',
    };
  }

  private async handleAPIError(response: Response): Promise<ChatError> {
    let message = `API error: ${response.status}`;
    let code: ChatErrorCode = 'API_FAILURE';

    try {
      const data = await response.json();
      message = data.error?.message ?? message;
    } catch {
      // Use default message
    }

    if (response.status === 429) {
      code = 'RATE_LIMITED';
      message = 'Rate limited. Please wait a moment before trying again.';
    }

    return {
      code,
      message,
      timestamp: Date.now(),
      retryable: response.status >= 500 || response.status === 429,
    };
  }

  private normalizeError(err: unknown): ChatError {
    if (err && typeof err === 'object' && 'code' in err) {
      return err as ChatError;
    }

    if (err instanceof Error) {
      if (err.name === 'AbortError') {
        return {
          code: 'TIMEOUT',
          message: 'Request timed out. Please try again.',
          timestamp: Date.now(),
          retryable: true,
        };
      }

      if (err.message.includes('fetch') || err.message.includes('network')) {
        return {
          code: 'NETWORK_ERROR',
          message: 'Network error. Check your connection and try again.',
          timestamp: Date.now(),
          retryable: true,
        };
      }

      return {
        code: 'UNKNOWN',
        message: err.message,
        timestamp: Date.now(),
        retryable: false,
      };
    }

    return {
      code: 'UNKNOWN',
      message: 'An unexpected error occurred.',
      timestamp: Date.now(),
      retryable: false,
    };
  }
}

// ============================================================================
// GENERATOR FACTORY
// ============================================================================

/**
 * Factory to get appropriate generator based on mode
 * Why factory:
 * - Centralizes generator selection logic
 * - Easy to add new providers
 * - Mode-aware without polluting caller code
 */
export const createResponseGenerator = (
  mode: ChatMode,
  useMockResponses: boolean,
  apiConfig?: {
    apiUrl: string;
    apiKey: string;
    model: string;
    timeout?: number;
  }
): ResponseGenerator => {
  // Preview mode respects mock toggle
  if (mode === 'preview' && useMockResponses) {
    return new MockResponseGenerator();
  }

  // Live mode or preview with real API
  if (apiConfig?.apiKey) {
    return new APIResponseGenerator(apiConfig);
  }

  // Fallback to mock if no API configured
  console.warn('No API configured, falling back to mock responses');
  return new MockResponseGenerator();
};

// ============================================================================
// MAIN RESPONSE FUNCTION
// ============================================================================

/**
 * Main entry point for generating responses
 * Why single function:
 * - Simple interface for callers
 * - Handles generator selection internally
 * - Consistent error handling
 */
export const generateReply = async (
  messages: ChatMessage[],
  mode: ChatMode,
  config: {
    systemPrompt: string;
    useMockResponses: boolean;
    apiConfig?: {
      apiUrl: string;
      apiKey: string;
      model: string;
      timeout?: number;
    };
    maxTokens?: number;
    temperature?: number;
  },
  onStream?: StreamHandler
): Promise<AIResponse> => {
  const generator = createResponseGenerator(
    mode,
    config.useMockResponses,
    config.apiConfig
  );

  const context: AIRequestContext = {
    messages,
    systemPrompt: config.systemPrompt,
    mode,
    config: {
      maxTokens: config.maxTokens,
      temperature: config.temperature,
    },
  };

  // Use streaming if available and handler provided
  if (onStream && generator.generateStream) {
    return generator.generateStream(context, onStream);
  }

  return generator.generate(context);
};
