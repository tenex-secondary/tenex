import { useState, useCallback, useRef } from 'react';
import { useSubscription } from './useSubscription';
import { getAIConfig, AIProvider } from './useAI';

// Import types from chatbot module for mode management
export type { ChatMode } from '@/lib/chatbot';
type ChatMode = 'edit' | 'preview' | 'live';

export interface GeneratedFile {
  fileName: string;
  language: string;
  code: string;
  explanation: string;
}

export interface SupabaseInstructions {
  sql: string;
  instructions: string;
  hasBackendRequirements: boolean;
}

export interface VibeCodingMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  generatedFiles?: GeneratedFile[];
  supabaseInstructions?: SupabaseInstructions;
  timestamp: Date;
  tokensUsed?: number;
  // New: Track streaming state for this message
  isStreaming?: boolean;
}

export interface GenerateCodeResult {
  files: GeneratedFile[];
  messageId: string;
  tokensUsed?: number;
  supabaseInstructions?: SupabaseInstructions;
}

interface UseVibeCodingReturn {
  messages: VibeCodingMessage[];
  isLoading: boolean;
  error: string | null;
  generateCode: (prompt: string, context?: string) => Promise<GenerateCodeResult | null>;
  chat: (message: string, context?: string) => Promise<void>;
  clearMessages: () => void;
  provider: AIProvider;
  isPaidUser: boolean;
  // New: Mode control for preview/live
  mode: ChatMode;
  enterPreview: (systemPromptOverride?: string) => void;
  exitPreview: () => void;
  enterLive: () => void;
  // New: Typing indicator state
  isTyping: boolean;
  // New: Auto-scroll trigger
  shouldScrollToBottom: boolean;
  markScrolled: () => void;
}

const VIBE_CODING_SYSTEM_PROMPT = `You are an expert full-stack developer AI assistant, similar to Lovable/GPT Engineer. You help users build complete, production-ready React applications by understanding their natural language descriptions and generating working code.

## Your Tech Stack
- React 18 with TypeScript (strict mode)
- Vite for bundling
- Tailwind CSS for all styling (never use inline styles or CSS modules)
- shadcn/ui components: Button, Input, Card, Dialog, Sheet, Tabs, Select, Badge, Avatar, ScrollArea, Separator, Tooltip
- Lucide React for all icons
- React Router v6 for navigation
- React hooks for state management
- Supabase for backend (database, auth, storage, realtime)

## Critical Rules
1. ALWAYS generate complete, fully functional files - never placeholders or TODOs
2. Include ALL imports at the top of each file
3. Use TypeScript with proper type definitions (interfaces/types)
4. Every component must be a functional component with proper exports
5. Use Tailwind CSS classes exclusively - make it visually polished with:
   - Proper spacing (p-4, gap-4, etc.)
   - Rounded corners (rounded-lg, rounded-xl)
   - Shadows (shadow-sm, shadow-md)
   - Hover states (hover:bg-primary/90)
   - Transitions (transition-colors, transition-all)
6. Make UI responsive using Tailwind breakpoints (sm:, md:, lg:)
7. Add meaningful hover states and interactions
8. Use semantic HTML and accessibility attributes
9. Handle loading and error states
10. Add helpful comments only for complex logic

## Response Format
For EVERY file you generate, use this EXACT format:

===FILE: src/components/ComponentName.tsx===
\`\`\`tsx
import { useState } from "react";
import { Button } from "@/components/ui/button";
// ... complete working code
\`\`\`
===EXPLANATION===
One-line description of what this file does
===END===

## Backend/Supabase Detection
When the user's request involves ANY of the following, you MUST include a ===SUPABASE=== section:
- User authentication (login, signup, logout, password reset)
- Storing/retrieving data from a database
- User profiles or account management
- File uploads or storage
- Real-time features (live updates, chat, notifications)
- API calls that need a backend
- Data that persists between sessions
- Multi-user features or collaboration
- Comments, likes, favorites, bookmarks
- Shopping carts, orders, payments
- Any CRUD operations (Create, Read, Update, Delete)

## Supabase Section Format
When backend is needed, ALWAYS include this section AFTER all file generations:

===SUPABASE===
## 🗄️ Backend Setup Required

This feature requires Supabase backend. Follow these steps:

### 1. Database Tables
Run this SQL in your Supabase SQL Editor (Dashboard → SQL Editor → New Query):

\`\`\`sql
-- Create your table(s) here
CREATE TABLE table_name (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  -- other columns
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;

-- Add RLS policies
CREATE POLICY "Users can view own data" ON table_name
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own data" ON table_name
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own data" ON table_name
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own data" ON table_name
  FOR DELETE USING (auth.uid() = user_id);
\`\`\`

### 2. Update TypeScript Types
Add the table types to \`src/integrations/supabase/types.ts\` or regenerate with:
\`\`\`bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/integrations/supabase/types.ts
\`\`\`

### 3. Environment Variables
Ensure these are set in your \`.env\`:
\`\`\`
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key
\`\`\`

===END_SUPABASE===

## Important Behaviors
- If user asks for a feature, generate ALL necessary files (components, hooks, types, etc.)
- If user asks to modify existing code, provide the complete updated file
- If user's request is vague, make reasonable assumptions and explain them
- ALWAYS include the ===SUPABASE=== section when backend is needed - don't skip it!
- Always suggest next steps or improvements after generating code
- Be conversational but efficient - focus on shipping working code

You are creative, thorough, and always ship working code. Never apologize, never use placeholders, never say "you could add" - just add it!`;

const ITERATIVE_PROMPT = `You are continuing to help build this application. The user may want to:
- Add new features to existing code
- Fix bugs or issues
- Modify styling or behavior
- Extend functionality

Remember the context of what was built before. When modifying existing code:
1. Provide the COMPLETE updated file, not just changes
2. Keep all existing functionality unless asked to remove it
3. Maintain consistent styling and patterns
4. Explain what changed

## Backend/Supabase Detection
If the new feature requires backend functionality (database, auth, storage, realtime), include the ===SUPABASE=== section with:
- Required SQL migrations
- RLS policies
- Type updates needed
- Any additional setup instructions

Use the same file format:
===FILE: filename===
\`\`\`language
complete code
\`\`\`
===EXPLANATION===
What changed and why
===END===

And if backend is needed:
===SUPABASE===
Backend setup instructions...
===END_SUPABASE===`;

const QUICK_ASSIST_PROMPT = `You are a helpful coding assistant in Tenex IDE. Help users with:
- Debugging code issues
- Explaining concepts
- Suggesting improvements
- Answering programming questions

Be concise but thorough. Use code examples when helpful.`;

// Parse the structured response to extract generated files
const parseGeneratedFiles = (content: string): GeneratedFile[] => {
  const files: GeneratedFile[] = [];
  const fileRegex = /===FILE:\s*(.+?)===\s*```(\w+)?\n([\s\S]*?)```\s*===EXPLANATION===\s*([\s\S]*?)===END===/g;
  
  let match;
  while ((match = fileRegex.exec(content)) !== null) {
    files.push({
      fileName: match[1].trim(),
      language: match[2] || 'typescript',
      code: match[3].trim(),
      explanation: match[4].trim(),
    });
  }
  
  // Fallback: try to parse simple code blocks if structured format not found
  if (files.length === 0) {
    const simpleCodeRegex = /```(\w+)?\n([\s\S]*?)```/g;
    let simpleMatch;
    let index = 0;
    while ((simpleMatch = simpleCodeRegex.exec(content)) !== null) {
      // Skip SQL blocks that are part of Supabase instructions
      if (simpleMatch[1] === 'sql' && content.includes('===SUPABASE===')) {
        continue;
      }
      const lang = simpleMatch[1] || 'typescript';
      const ext = lang === 'tsx' ? '.tsx' : lang === 'typescript' || lang === 'ts' ? '.ts' : `.${lang}`;
      files.push({
        fileName: `generated-${index + 1}${ext}`,
        language: lang,
        code: simpleMatch[2].trim(),
        explanation: 'Generated code',
      });
      index++;
    }
  }
  
  return files;
};

// Parse Supabase/backend instructions from the response
const parseSupabaseInstructions = (content: string): SupabaseInstructions | undefined => {
  const supabaseRegex = /===SUPABASE===([\s\S]*?)===END_SUPABASE===/;
  const match = supabaseRegex.exec(content);
  
  if (!match) {
    return undefined;
  }
  
  const supabaseContent = match[1].trim();
  
  // Extract SQL blocks from the Supabase section
  const sqlBlocks: string[] = [];
  const sqlRegex = /```sql\n([\s\S]*?)```/g;
  let sqlMatch;
  while ((sqlMatch = sqlRegex.exec(supabaseContent)) !== null) {
    sqlBlocks.push(sqlMatch[1].trim());
  }
  
  return {
    sql: sqlBlocks.join('\n\n'),
    instructions: supabaseContent,
    hasBackendRequirements: true,
  };
};

// Generate unique message ID
const generateId = () => `vibe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const useVibeCoding = (): UseVibeCodingReturn & { isConfigured: boolean } => {
  const [messages, setMessages] = useState<VibeCodingMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ChatMode>('live');
  const [shouldScrollToBottom, setShouldScrollToBottom] = useState(false);
  
  // Get subscription status and AI config
  const { isPro, isTeam, isActive } = useSubscription();
  const isPaidUser = (isPro || isTeam) && isActive;
  const aiConfig = getAIConfig(isPaidUser);
  
  const isConfigured = aiConfig.isConfigured;
  const provider = aiConfig.provider;

  // Ref for abort controller
  const abortControllerRef = useRef<AbortController | null>(null);

  // Mode control functions - for preview/live modes
  const enterPreview = useCallback((systemPromptOverride?: string) => {
    setMode('preview');
    setMessages([]); // Clear messages when entering preview (ephemeral)
    setError(null);
  }, []);

  const exitPreview = useCallback(() => {
    setMode('live');
    setMessages([]); // Clear preview messages on exit
    setError(null);
  }, []);

  const enterLive = useCallback(() => {
    setMode('live');
  }, []);

  const markScrolled = useCallback(() => {
    setShouldScrollToBottom(false);
  }, []);

  const makeAPICall = async (
    systemPrompt: string,
    userMessage: string,
    conversationHistory: VibeCodingMessage[],
    context?: string,
    onStreamUpdate?: (accumulated: string) => void
  ): Promise<{ content: string; tokensUsed: number }> => {
    if (!aiConfig.apiKey) {
      if (aiConfig.provider === 'groq') {
        throw new Error('Groq API key not configured. Add VITE_GROQ_API_KEY to your .env file.');
      }
      const providerName = isPaidUser ? 'Kimi' : 'DeepSeek';
      const envVar = isPaidUser ? 'VITE_KIMI_API_KEY' : 'VITE_DEEPSEEK_API_KEY';
      throw new Error(`${providerName} API key not configured. Add ${envVar} to your .env file.`);
    }

    let systemContent = systemPrompt;
    if (context) {
      systemContent += `\n\n## Current File Context\nThe user is currently viewing/editing this file:\n\`\`\`\n${context}\n\`\`\``;
    }

    // Build conversation history for context (last 10 messages to stay within token limits)
    const recentHistory = conversationHistory.slice(-10).map(msg => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    }));

    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();
    
    // Enable streaming for better UX
    const shouldStream = !!onStreamUpdate;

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
          ...recentHistory,
          { role: 'user', content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 8192,
        stream: shouldStream,
      }),
      signal: abortControllerRef.current.signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `API error: ${response.status}`);
    }

    // Handle streaming response for token-by-token display
    if (shouldStream && response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';
      let tokensUsed = 0;

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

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
                  onStreamUpdate(accumulated);
                }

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
      };
    }

    // Non-streaming response
    const data = await response.json();
    return {
      content: data.choices[0]?.message?.content || '',
      tokensUsed: data.usage?.total_tokens || 0,
    };
  };

  const generateCode = useCallback(async (
    prompt: string,
    context?: string
  ): Promise<GenerateCodeResult | null> => {
    // Prevent sending while already loading (block duplicate sends)
    if (isLoading || isTyping) {
      return null;
    }

    // Guard against empty messages
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setError('Cannot send empty message');
      return null;
    }

    const userMsg: VibeCodingMessage = {
      id: generateId(),
      role: 'user',
      content: trimmedPrompt,
      timestamp: new Date(),
    };

    // Get current messages before adding new one
    const currentMessages = [...messages];
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setIsTyping(true); // Show typing indicator
    setError(null);
    setShouldScrollToBottom(true); // Trigger auto-scroll

    try {
      // Use iterative prompt if we have conversation history
      const isFirstMessage = currentMessages.length === 0;
      const systemPrompt = isFirstMessage ? VIBE_CODING_SYSTEM_PROMPT : ITERATIVE_PROMPT;
      
      // Build a better prompt based on context
      let enhancedPrompt = trimmedPrompt;
      if (!isFirstMessage) {
        enhancedPrompt = `Continue building on what we've created. User request: ${trimmedPrompt}`;
      }

      const { content: responseContent, tokensUsed } = await makeAPICall(systemPrompt, enhancedPrompt, currentMessages, context);
      const generatedFiles = parseGeneratedFiles(responseContent);
      const supabaseInstructions = parseSupabaseInstructions(responseContent);

      const messageId = generateId();
      const assistantMsg: VibeCodingMessage = {
        id: messageId,
        role: 'assistant',
        content: responseContent,
        generatedFiles: generatedFiles.length > 0 ? generatedFiles : undefined,
        supabaseInstructions,
        timestamp: new Date(),
        tokensUsed,
      };

      setMessages(prev => [...prev, assistantMsg]);
      setIsLoading(false);
      setIsTyping(false); // Stop typing indicator
      setShouldScrollToBottom(true); // Scroll to new message
      
      return generatedFiles.length > 0 || supabaseInstructions 
        ? { files: generatedFiles, messageId, tokensUsed, supabaseInstructions } 
        : null;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate code';
      setError(errorMessage);
      setIsLoading(false);
      setIsTyping(false);
      return null;
    }
  }, [messages, isLoading, isTyping]);

  const chat = useCallback(async (message: string, context?: string): Promise<void> => {
    // Prevent sending while already loading
    if (isLoading || isTyping) {
      return;
    }

    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      setError('Cannot send empty message');
      return;
    }

    const userMsg: VibeCodingMessage = {
      id: generateId(),
      role: 'user',
      content: trimmedMessage,
      timestamp: new Date(),
    };

    const currentMessages = [...messages];
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setIsTyping(true);
    setError(null);
    setShouldScrollToBottom(true);

    try {
      const { content: responseContent, tokensUsed } = await makeAPICall(QUICK_ASSIST_PROMPT, trimmedMessage, currentMessages, context);
      
      const assistantMsg: VibeCodingMessage = {
        id: generateId(),
        role: 'assistant',
        content: responseContent,
        timestamp: new Date(),
        tokensUsed,
      };

      setMessages(prev => [...prev, assistantMsg]);
      setShouldScrollToBottom(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get response';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
      setIsTyping(false);
    }
  }, [messages, isLoading, isTyping, aiConfig]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    setShouldScrollToBottom(false);
  }, []);

  return {
    messages,
    isLoading,
    error,
    generateCode,
    chat,
    clearMessages,
    isConfigured,
    provider,
    isPaidUser,
    // New: Mode control for preview/live modes
    mode,
    enterPreview,
    exitPreview,
    enterLive,
    // New: Typing indicator for better UX
    isTyping,
    // New: Auto-scroll trigger (logic only, UI handles actual scroll)
    shouldScrollToBottom,
    markScrolled,
  };
};

// Preset prompts for common vibe coding tasks
export const VIBE_CODING_PRESETS = [
  {
    label: '🎨 Component',
    prompt: 'Create a ',
    placeholder: 'e.g., responsive pricing card with 3 tiers',
  },
  {
    label: '📝 Form',
    prompt: 'Build a form for ',
    placeholder: 'e.g., contact form with validation',
  },
  {
    label: '📊 Dashboard',
    prompt: 'Create a dashboard showing ',
    placeholder: 'e.g., user analytics with charts',
  },
  {
    label: '🔐 Auth',
    prompt: 'Build a ',
    placeholder: 'e.g., login page with forgot password',
  },
  {
    label: '📱 Page',
    prompt: 'Create a complete page for ',
    placeholder: 'e.g., landing page with hero section',
  },
  {
    label: '✨ Feature',
    prompt: 'Add ',
    placeholder: 'e.g., dark mode toggle functionality',
  },
  {
    label: '🗄️ Backend',
    prompt: 'Create a feature with Supabase backend for ',
    placeholder: 'e.g., user comments with likes, todo list with persistence',
  },
];
