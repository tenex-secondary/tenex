import { useState, useCallback } from 'react';
import { useSubscription } from './useSubscription';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  tokensUsed?: number;
}

export type AIProvider = 'groq' | 'kimi' | 'deepseek';

interface UseAIOptions {
  systemPrompt?: string;
  maxTokens?: number;
}

interface UseAIReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  sendMessage: (message: string, context?: string) => Promise<string>;
  clearMessages: () => void;
  isConfigured: boolean;
  provider: AIProvider;
  isPaidUser: boolean;
}

// API Configuration - Using Groq for testing
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
const GROQ_MODEL = 'llama-3.3-70b-versatile'; // Fast and capable model

// Future production APIs (Kimi for paid, DeepSeek for free)
const KIMI_API_URL = 'https://api.moonshot.cn/v1/chat/completions';
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';
const KIMI_API_KEY = import.meta.env.VITE_KIMI_API_KEY || '';
const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY || '';
const KIMI_MODEL = 'moonshot-v1-8k';
const DEEPSEEK_MODEL = 'deepseek-chat';

// Use Groq for testing (set to false to use Kimi/DeepSeek in production)
const USE_GROQ_FOR_TESTING = true;

const DEFAULT_SYSTEM_PROMPT = `You are an expert coding assistant integrated into the Tenex IDE. Your role is to help developers write better code, debug issues, explain concepts, and provide coding suggestions.

Key responsibilities:
- Help with React, TypeScript, JavaScript, CSS, and HTML code
- Explain code concepts clearly and concisely
- Suggest improvements and best practices
- Debug errors and provide fixes
- Generate code snippets on request
- Answer questions about programming concepts

Always provide code examples when relevant. Format code using markdown code blocks with the appropriate language tag. Be concise but thorough.`;

const generateId = () => `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const useAI = (options: UseAIOptions = {}): UseAIReturn => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { isPro, isTeam, isActive } = useSubscription();
  
  // Determine which provider to use based on subscription
  const isPaidUser = (isPro || isTeam) && isActive;
  
  // Use Groq for testing, otherwise use Kimi (paid) or DeepSeek (free)
  let provider: AIProvider;
  let apiUrl: string;
  let apiKey: string;
  let model: string;
  
  if (USE_GROQ_FOR_TESTING) {
    provider = 'groq';
    apiUrl = GROQ_API_URL;
    apiKey = GROQ_API_KEY;
    model = GROQ_MODEL;
  } else {
    provider = isPaidUser ? 'kimi' : 'deepseek';
    apiUrl = isPaidUser ? KIMI_API_URL : DEEPSEEK_API_URL;
    apiKey = isPaidUser ? KIMI_API_KEY : DEEPSEEK_API_KEY;
    model = isPaidUser ? KIMI_MODEL : DEEPSEEK_MODEL;
  }
  
  const systemPrompt = options.systemPrompt || DEFAULT_SYSTEM_PROMPT;
  const maxTokens = options.maxTokens || 4096;

  // Check if API key is configured for the current provider
  const isConfigured = !!apiKey;

  const sendMessage = useCallback(async (userMessage: string, context?: string): Promise<string> => {
    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setError(null);

    try {
      // Build message history for context (limit to last 10 messages)
      const messageHistory = messages.slice(-10).map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      // Build system message with optional code context
      let systemContent = systemPrompt;
      if (context) {
        systemContent += `\n\nCurrent code context:\n\`\`\`\n${context}\n\`\`\``;
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemContent },
            ...messageHistory,
            { role: 'user', content: userMessage },
          ],
          temperature: 0.7,
          max_tokens: maxTokens,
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
      return assistantContent;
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
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [messages, model, systemPrompt, apiUrl, apiKey, maxTokens]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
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
  };
};

// Export API configuration for use in other hooks
export const getAIConfig = (isPaidUser: boolean) => {
  // Use Groq for testing
  if (USE_GROQ_FOR_TESTING) {
    return {
      apiUrl: GROQ_API_URL,
      apiKey: GROQ_API_KEY,
      model: GROQ_MODEL,
      provider: 'groq' as AIProvider,
      isConfigured: !!GROQ_API_KEY,
    };
  }
  
  // Production: Kimi for paid users, DeepSeek for free users
  return {
    apiUrl: isPaidUser ? KIMI_API_URL : DEEPSEEK_API_URL,
    apiKey: isPaidUser ? KIMI_API_KEY : DEEPSEEK_API_KEY,
    model: isPaidUser ? KIMI_MODEL : DEEPSEEK_MODEL,
    provider: (isPaidUser ? 'kimi' : 'deepseek') as AIProvider,
    isConfigured: isPaidUser ? !!KIMI_API_KEY : !!DEEPSEEK_API_KEY,
  };
};
