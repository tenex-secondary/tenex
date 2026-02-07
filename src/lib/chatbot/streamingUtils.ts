/**
 * Streaming Response Utilities
 * 
 * Handles token-by-token response delivery for better UX.
 * 
 * Why streaming matters:
 * - Users see immediate feedback (lower perceived latency)
 * - Long responses don't freeze the UI
 * - Can cancel mid-response
 * - Feels more "AI-like" and engaging
 */

import { StreamHandler } from './types';

// ============================================================================
// STREAM SIMULATOR
// ============================================================================

/**
 * Simulates streaming when real streaming isn't available
 * 
 * Why simulation:
 * - Not all AI APIs support streaming
 * - Mock responses need to feel like real streaming
 * - Consistent UX regardless of backend capability
 */
export class StreamSimulator {
  private aborted: boolean = false;
  private timeoutIds: number[] = [];

  /**
   * Simulate streaming a complete response token by token
   */
  async simulateStream(
    fullResponse: string,
    onToken: StreamHandler,
    options?: {
      // Average delay between tokens in ms
      tokenDelayMs?: number;
      // Variance in delay (adds randomness for natural feel)
      delayVariance?: number;
      // Strategy for chunking
      chunkStrategy?: 'word' | 'character' | 'sentence';
    }
  ): Promise<void> {
    const {
      tokenDelayMs = 30,
      delayVariance = 20,
      chunkStrategy = 'word',
    } = options ?? {};

    const chunks = this.chunkResponse(fullResponse, chunkStrategy);
    let accumulated = '';

    for (let i = 0; i < chunks.length; i++) {
      if (this.aborted) {
        // Clean up on abort
        onToken('', accumulated, true);
        return;
      }

      const chunk = chunks[i];
      accumulated += chunk;
      
      const isLast = i === chunks.length - 1;
      onToken(chunk, accumulated, isLast);

      if (!isLast) {
        // Variable delay for natural feel
        const delay = tokenDelayMs + (Math.random() * delayVariance * 2) - delayVariance;
        await this.delay(Math.max(10, delay));
      }
    }
  }

  /**
   * Abort ongoing simulation
   */
  abort(): void {
    this.aborted = true;
    this.timeoutIds.forEach(id => clearTimeout(id));
    this.timeoutIds = [];
  }

  /**
   * Reset for new simulation
   */
  reset(): void {
    this.aborted = false;
    this.timeoutIds = [];
  }

  /**
   * Check if currently streaming
   */
  isStreaming(): boolean {
    return !this.aborted && this.timeoutIds.length > 0;
  }

  private chunkResponse(text: string, strategy: 'word' | 'character' | 'sentence'): string[] {
    switch (strategy) {
      case 'character':
        return text.split('');
      
      case 'sentence':
        // Split on sentence boundaries but keep delimiters
        return text.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) ?? [text];
      
      case 'word':
      default:
        // Split on word boundaries, preserving spaces
        const words = text.split(/(\s+)/);
        // Combine word + following space into single chunk
        const chunks: string[] = [];
        for (let i = 0; i < words.length; i += 2) {
          const word = words[i] ?? '';
          const space = words[i + 1] ?? '';
          if (word || space) {
            chunks.push(word + space);
          }
        }
        return chunks;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => {
      const id = setTimeout(resolve, ms) as unknown as number;
      this.timeoutIds.push(id);
    });
  }
}

// ============================================================================
// STREAM BUFFER
// ============================================================================

/**
 * Buffers streamed tokens for batch UI updates
 * 
 * Why buffer:
 * - Reduces render frequency (performance)
 * - Smoother visual updates
 * - Can handle burst of tokens gracefully
 */
export class StreamBuffer {
  private buffer: string = '';
  private accumulated: string = '';
  private flushCallback: StreamHandler;
  private flushIntervalMs: number;
  private flushTimeoutId: number | null = null;
  private isDone: boolean = false;

  constructor(
    onFlush: StreamHandler,
    options?: { flushIntervalMs?: number }
  ) {
    this.flushCallback = onFlush;
    this.flushIntervalMs = options?.flushIntervalMs ?? 50;
  }

  /**
   * Add token to buffer
   */
  push(token: string, done: boolean): void {
    this.buffer += token;
    this.isDone = done;

    if (done) {
      // Flush immediately on completion
      this.flush();
    } else if (!this.flushTimeoutId) {
      // Schedule flush
      this.flushTimeoutId = setTimeout(
        () => this.flush(),
        this.flushIntervalMs
      ) as unknown as number;
    }
  }

  /**
   * Force flush buffer
   */
  flush(): void {
    if (this.flushTimeoutId) {
      clearTimeout(this.flushTimeoutId);
      this.flushTimeoutId = null;
    }

    if (this.buffer) {
      this.accumulated += this.buffer;
      this.flushCallback(this.buffer, this.accumulated, this.isDone);
      this.buffer = '';
    } else if (this.isDone) {
      // Ensure done signal is sent even with empty buffer
      this.flushCallback('', this.accumulated, true);
    }
  }

  /**
   * Reset buffer state
   */
  reset(): void {
    this.buffer = '';
    this.accumulated = '';
    this.isDone = false;
    if (this.flushTimeoutId) {
      clearTimeout(this.flushTimeoutId);
      this.flushTimeoutId = null;
    }
  }

  /**
   * Get current accumulated content
   */
  getAccumulated(): string {
    return this.accumulated + this.buffer;
  }
}

// ============================================================================
// TYPING INDICATOR LOGIC
// ============================================================================

/**
 * Manages typing indicator state based on stream activity
 * 
 * Why separate logic:
 * - Typing indicator has distinct lifecycle from message content
 * - Needs debouncing to avoid flicker
 * - Should remain visible briefly after stream ends
 */
export class TypingIndicatorController {
  private isTyping: boolean = false;
  private hideTimeoutId: number | null = null;
  private onChange: (isTyping: boolean) => void;
  private hideDelayMs: number;

  constructor(
    onChange: (isTyping: boolean) => void,
    options?: { hideDelayMs?: number }
  ) {
    this.onChange = onChange;
    this.hideDelayMs = options?.hideDelayMs ?? 200;
  }

  /**
   * Show typing indicator
   */
  show(): void {
    if (this.hideTimeoutId) {
      clearTimeout(this.hideTimeoutId);
      this.hideTimeoutId = null;
    }

    if (!this.isTyping) {
      this.isTyping = true;
      this.onChange(true);
    }
  }

  /**
   * Hide typing indicator with delay
   */
  hide(): void {
    if (this.hideTimeoutId) {
      return; // Already scheduled
    }

    this.hideTimeoutId = setTimeout(() => {
      this.isTyping = false;
      this.hideTimeoutId = null;
      this.onChange(false);
    }, this.hideDelayMs) as unknown as number;
  }

  /**
   * Immediately hide without delay
   */
  hideImmediately(): void {
    if (this.hideTimeoutId) {
      clearTimeout(this.hideTimeoutId);
      this.hideTimeoutId = null;
    }

    if (this.isTyping) {
      this.isTyping = false;
      this.onChange(false);
    }
  }

  /**
   * Get current typing state
   */
  getIsTyping(): boolean {
    return this.isTyping;
  }

  /**
   * Cleanup
   */
  dispose(): void {
    if (this.hideTimeoutId) {
      clearTimeout(this.hideTimeoutId);
      this.hideTimeoutId = null;
    }
  }
}

// ============================================================================
// AUTO-SCROLL CONTROLLER
// ============================================================================

/**
 * Manages auto-scroll triggering based on stream activity
 * 
 * Why controller:
 * - Prevents excessive scroll events during streaming
 * - Respects user intent if they scrolled up
 * - Debounces scroll triggers
 */
export class AutoScrollController {
  private shouldScroll: boolean = true;
  private userScrolledUp: boolean = false;
  private lastContentLength: number = 0;
  private scrollThreshold: number;
  private onScrollTrigger: () => void;

  constructor(
    onScrollTrigger: () => void,
    options?: { scrollThreshold?: number }
  ) {
    this.onScrollTrigger = onScrollTrigger;
    this.scrollThreshold = options?.scrollThreshold ?? 100;
  }

  /**
   * Update with new content
   * Triggers scroll only if appropriate
   */
  onContentUpdate(contentLength: number): void {
    // Don't scroll if user deliberately scrolled up
    if (this.userScrolledUp) {
      return;
    }

    // Scroll on significant content changes
    const lengthDelta = contentLength - this.lastContentLength;
    if (lengthDelta >= this.scrollThreshold || this.lastContentLength === 0) {
      this.lastContentLength = contentLength;
      this.onScrollTrigger();
    }
  }

  /**
   * Called when message stream completes
   * Always scroll to show final message
   */
  onStreamComplete(): void {
    if (!this.userScrolledUp) {
      this.onScrollTrigger();
    }
    this.lastContentLength = 0;
  }

  /**
   * User manually scrolled - detect if they scrolled up
   */
  onUserScroll(scrollTop: number, scrollHeight: number, clientHeight: number): void {
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    // Consider scrolled up if more than 100px from bottom
    this.userScrolledUp = distanceFromBottom > 100;
  }

  /**
   * Reset scroll state (e.g., on new conversation)
   */
  reset(): void {
    this.shouldScroll = true;
    this.userScrolledUp = false;
    this.lastContentLength = 0;
  }

  /**
   * Re-enable auto-scroll
   */
  enableAutoScroll(): void {
    this.userScrolledUp = false;
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

export const createStreamSimulator = (): StreamSimulator => {
  return new StreamSimulator();
};

export const createStreamBuffer = (
  onFlush: StreamHandler,
  flushIntervalMs?: number
): StreamBuffer => {
  return new StreamBuffer(onFlush, { flushIntervalMs });
};

export const createTypingIndicator = (
  onChange: (isTyping: boolean) => void
): TypingIndicatorController => {
  return new TypingIndicatorController(onChange);
};

export const createAutoScrollController = (
  onScrollTrigger: () => void
): AutoScrollController => {
  return new AutoScrollController(onScrollTrigger);
};
