/**
 * useChatbot React Hook
 * 
 * Provides a React-friendly interface to the chat engine.
 * 
 * Why a hook wrapper:
 * - Manages engine lifecycle with React
 * - Handles re-renders on state changes
 * - Provides stable function references
 * - Integrates with React's model
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ChatMessage,
  ChatMode,
  ModeConfig,
  ChatError,
  UseChatReturn,
  UseModeControllerReturn,
} from './types';
import {
  ChatEngine,
  ChatEngineConfig,
  createChatEngine,
} from './chatEngine';

// ============================================================================
// MAIN HOOK
// ============================================================================

export interface UseChatbotOptions {
  // Required: System prompt for the bot
  systemPrompt: string;
  // API configuration (required for live mode)
  apiConfig?: {
    apiUrl: string;
    apiKey: string;
    model: string;
    timeout?: number;
  };
  // Initial mode (default: 'edit')
  initialMode?: ChatMode;
  // Enable real streaming from API
  enableStreaming?: boolean;
  // Simulate streaming for better UX
  simulateStreaming?: boolean;
  // Max retry attempts
  maxRetries?: number;
  // Callback when messages change (for persistence)
  onMessagesChange?: (messages: ChatMessage[]) => void;
}

export interface UseChatbotReturn extends UseChatReturn {
  // Mode controller for advanced mode management
  modeController: UseModeControllerReturn;
  // Engine reference for advanced use cases
  engine: ChatEngine;
  // Cancel ongoing operation
  cancel: () => void;
  // Check if API is configured
  isConfigured: boolean;
}

export const useChatbot = (options: UseChatbotOptions): UseChatbotReturn => {
  // Use ref to track scroll container
  const scrollRef = useRef<(() => void) | null>(null);
  
  // Create engine once
  const [engine] = useState(() => {
    const config: ChatEngineConfig = {
      systemPrompt: options.systemPrompt,
      apiConfig: options.apiConfig,
      initialMode: options.initialMode ?? 'edit',
      enableStreaming: options.enableStreaming ?? false,
      simulateStreaming: options.simulateStreaming ?? true,
      maxRetries: options.maxRetries ?? 2,
      onMessagesChange: options.onMessagesChange,
      onScrollNeeded: () => scrollRef.current?.(),
    };
    return createChatEngine(config);
  });

  // State from engine
  const [state, setState] = useState(() => engine.getState());

  // Subscribe to engine state changes
  useEffect(() => {
    const unsubscribe = engine.subscribe(setState);
    return () => {
      unsubscribe();
      engine.dispose();
    };
  }, [engine]);

  // ==========================================================================
  // STABLE ACTION CALLBACKS
  // ==========================================================================

  const sendMessage = useCallback(
    async (content: string): Promise<void> => {
      await engine.sendMessage(content);
    },
    [engine]
  );

  const clearMessages = useCallback(() => {
    engine.clearMessages();
  }, [engine]);

  const switchMode = useCallback(
    (mode: ChatMode, config?: Partial<ModeConfig>) => {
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
    [engine]
  );

  const markScrolled = useCallback(() => {
    engine.markScrolled();
  }, [engine]);

  const retry = useCallback(async () => {
    await engine.retry();
  }, [engine]);

  const cancel = useCallback(() => {
    engine.cancel();
  }, [engine]);

  // ==========================================================================
  // MODE CONTROLLER INTERFACE
  // ==========================================================================

  const modeController: UseModeControllerReturn = useMemo(
    () => ({
      currentMode: state.mode,
      config: state.config,
      enterPreview: (systemPromptOverride?: string, useMock?: boolean) => {
        engine.enterPreview(systemPromptOverride, useMock ?? true);
      },
      exitPreview: () => {
        engine.exitPreview();
      },
      enterLive: () => {
        engine.enterLive();
      },
      toggleMockResponses: () => {
        engine.toggleMockResponses();
      },
    }),
    [engine, state.mode, state.config]
  );

  // ==========================================================================
  // COMPUTED VALUES
  // ==========================================================================

  const isConfigured = useMemo(() => {
    return !!(options.apiConfig?.apiKey && options.apiConfig?.apiUrl);
  }, [options.apiConfig]);

  const canSend = useMemo(() => {
    return state.canSend && !state.isTyping && state.mode !== 'edit';
  }, [state.canSend, state.isTyping, state.mode]);

  // ==========================================================================
  // RETURN INTERFACE
  // ==========================================================================

  return {
    // State
    messages: state.messages,
    isTyping: state.isTyping,
    canSend,
    error: state.error,
    shouldScrollToBottom: state.shouldScrollToBottom,
    mode: state.mode,
    
    // Actions
    sendMessage,
    clearMessages,
    switchMode,
    markScrolled,
    retry,
    cancel,
    
    // Extended
    modeController,
    engine,
    isConfigured,
  };
};

// ============================================================================
// COMPANION HOOKS
// ============================================================================

/**
 * Hook for just mode management (lighter weight)
 */
export const useChatMode = (engine: ChatEngine): UseModeControllerReturn => {
  const [state, setState] = useState(() => engine.getState());

  useEffect(() => {
    return engine.subscribe(setState);
  }, [engine]);

  return useMemo(
    () => ({
      currentMode: state.mode,
      config: state.config,
      enterPreview: (systemPromptOverride?: string, useMock?: boolean) => {
        engine.enterPreview(systemPromptOverride, useMock ?? true);
      },
      exitPreview: () => {
        engine.exitPreview();
      },
      enterLive: () => {
        engine.enterLive();
      },
      toggleMockResponses: () => {
        engine.toggleMockResponses();
      },
    }),
    [engine, state.mode, state.config]
  );
};

/**
 * Hook for accessing just messages (for message list components)
 */
export const useChatMessages = (engine: ChatEngine): {
  messages: ChatMessage[];
  isTyping: boolean;
} => {
  const [state, setState] = useState(() => engine.getState());

  useEffect(() => {
    return engine.subscribe(setState);
  }, [engine]);

  return useMemo(
    () => ({
      messages: state.messages,
      isTyping: state.isTyping,
    }),
    [state.messages, state.isTyping]
  );
};

/**
 * Hook for auto-scroll management
 */
export const useChatAutoScroll = (
  engine: ChatEngine,
  scrollContainerRef: React.RefObject<HTMLElement>
): {
  handleScroll: () => void;
} => {
  const [state, setState] = useState(() => engine.getState());

  useEffect(() => {
    return engine.subscribe(setState);
  }, [engine]);

  // Auto-scroll when needed
  useEffect(() => {
    if (state.shouldScrollToBottom && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
      engine.markScrolled();
    }
  }, [state.shouldScrollToBottom, engine, scrollContainerRef]);

  const handleScroll = useCallback(() => {
    if (scrollContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
      engine.handleUserScroll(scrollTop, scrollHeight, clientHeight);
    }
  }, [engine, scrollContainerRef]);

  return { handleScroll };
};

/**
 * Hook for input field management
 */
export const useChatInput = (
  engine: ChatEngine
): {
  canSend: boolean;
  isTyping: boolean;
  handleSend: (content: string) => Promise<void>;
  handleKeyDown: (e: React.KeyboardEvent, content: string) => void;
} => {
  const [state, setState] = useState(() => engine.getState());

  useEffect(() => {
    return engine.subscribe(setState);
  }, [engine]);

  const canSend = state.canSend && !state.isTyping && state.mode !== 'edit';

  const handleSend = useCallback(
    async (content: string) => {
      if (!canSend || !content.trim()) return;
      await engine.sendMessage(content);
    },
    [engine, canSend]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, content: string) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend(content);
      }
    },
    [handleSend]
  );

  return {
    canSend,
    isTyping: state.isTyping,
    handleSend,
    handleKeyDown,
  };
};
