import { useState, useCallback, useRef } from 'react';
import { useSubscription } from './useSubscription';
import { getAIConfig, AIProvider } from './useAI';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  tokensUsed?: number;
}

interface UseGroqAIOptions {
  systemPrompt?: string;
}

interface UseGroqAIReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  sendMessage: (message: string, context?: string) => Promise<void>;
  clearMessages: () => void;
  isConfigured: boolean;
  provider: AIProvider;
  isPaidUser: boolean;
  // New: Typing indicator and scroll control
  isTyping: boolean;
  shouldScrollToBottom: boolean;
  markScrolled: () => void;
  // New: Prevent double-send
  canSend: boolean;
}

// Legacy: Keep for backwards compatibility but use new AI providers
// Paid users: Kimi API | Free users: DeepSeek API

const DEFAULT_SYSTEM_PROMPT = `You are an expert coding assistant integrated into the Tenex IDE. Your role is to help developers write better code, debug issues, explain concepts, and provide coding suggestions.

Key responsibilities:
- Help with React, TypeScript, JavaScript, CSS, and HTML code
- Explain code concepts clearly and concisely
- Suggest improvements and best practices
- Debug errors and provide fixes
- Generate code snippets on request
- Answer questions about programming concepts

Always provide code examples when relevant. Format code using markdown code blocks with the appropriate language tag. Be concise but thorough.`;

export const useGroqAI = (options: UseGroqAIOptions = {}): UseGroqAIReturn => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shouldScrollToBottom, setShouldScrollToBottom] = useState(false);

  // Get subscription status and AI config
  const { isPro, isTeam, isActive } = useSubscription();
  const isPaidUser = (isPro || isTeam) && isActive;
  const aiConfig = getAIConfig(isPaidUser);
  
  const systemPrompt = options.systemPrompt || DEFAULT_SYSTEM_PROMPT;

  // Check if API key is configured for the current provider
  const isConfigured = aiConfig.isConfigured;
  const provider = aiConfig.provider;
  
  // Computed: can only send when not loading and not typing
  const canSend = !isLoading && !isTyping;

  const generateId = () => `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const markScrolled = useCallback(() => {
    setShouldScrollToBottom(false);
  }, []);

  const sendMessage = useCallback(async (userMessage: string, context?: string) => {
    // Prevent sending while already processing (guard against double-send)
    if (isLoading || isTyping) {
      return;
    }

    // Guard against empty messages
    const trimmedMessage = userMessage.trim();
    if (!trimmedMessage) {
      setError('Cannot send empty message');
      return;
    }

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: trimmedMessage,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setIsTyping(true);
    setError(null);
    setShouldScrollToBottom(true);

    try {
      // Build message history for context (limit to last 10)
      const messageHistory = messages.slice(-10).map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      // Build system message with optional code context
      let systemContent = systemPrompt;
      if (context) {
        systemContent += `\n\nCurrent code context:\n\`\`\`\n${context}\n\`\`\``;
      }

      const response = await fetch(aiConfig.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${aiConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: aiConfig.model,
          messages: [
            { role: 'system', content: systemContent },
            ...messageHistory,
            { role: 'user', content: userMessage },
          ],
          temperature: 0.7,
          max_tokens: 4096,
          stream: false,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API error: ${response.status}`);
      }

      const data = await response.json();
      const assistantContent = data.choices?.[0]?.message?.content || 'No response received.';
      const tokensUsed = data.usage?.total_tokens || 0;

      const assistantMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: assistantContent,
        timestamp: new Date(),
        tokensUsed,
      };

      setMessages(prev => [...prev, assistantMsg]);
      setShouldScrollToBottom(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(errorMessage);
      
      // Add error message to chat
      const errorMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: `❌ Error: ${errorMessage}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      setIsTyping(false);
    }
  }, [messages, systemPrompt, aiConfig, isLoading, isTyping]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    setShouldScrollToBottom(false);
  }, []);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    isConfigured,
    provider,
    isPaidUser,
    // New: Typing indicator and scroll
    isTyping,
    shouldScrollToBottom,
    markScrolled,
    canSend,
  };
};
