import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useGroqAI, ChatMessage } from "@/hooks/useGroqAI";
import { 
  Bot, 
  Send, 
  Trash2, 
  X, 
  Loader2,
  Sparkles,
  Copy,
  Check,
  Code,
  MessageSquare
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface AIAssistantPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentCode?: string;
  currentFileName?: string;
  onInsertCode?: (code: string) => void;
  className?: string;
}

// Helper to parse markdown code blocks
const parseCodeBlocks = (content: string): { type: 'text' | 'code'; content: string; language?: string }[] => {
  const parts: { type: 'text' | 'code'; content: string; language?: string }[] = [];
  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    // Add text before code block
    if (match.index > lastIndex) {
      const text = content.slice(lastIndex, match.index).trim();
      if (text) {
        parts.push({ type: 'text', content: text });
      }
    }
    
    // Add code block
    parts.push({
      type: 'code',
      content: match[2].trim(),
      language: match[1] || 'plaintext',
    });
    
    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < content.length) {
    const text = content.slice(lastIndex).trim();
    if (text) {
      parts.push({ type: 'text', content: text });
    }
  }

  return parts.length > 0 ? parts : [{ type: 'text', content }];
};

// Code block component with copy and insert buttons
const CodeBlock = ({ 
  code, 
  language, 
  onInsert 
}: { 
  code: string; 
  language: string; 
  onInsert?: (code: string) => void;
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-2 rounded-lg overflow-hidden border border-border bg-[#1e1e1e]">
      <div className="flex items-center justify-between px-3 py-1.5 bg-secondary/50 border-b border-border">
        <span className="text-xs text-muted-foreground font-mono">{language}</span>
        <div className="flex items-center gap-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={handleCopy}
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-green-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy code</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {onInsert && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => onInsert(code)}
                  >
                    <Code className="h-3 w-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert into editor</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </div>
      <pre className="p-3 overflow-x-auto text-sm">
        <code className="text-[#d4d4d4] font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
          {code}
        </code>
      </pre>
    </div>
  );
};

// Message component
const ChatMessageComponent = ({ 
  message, 
  onInsertCode 
}: { 
  message: ChatMessage; 
  onInsertCode?: (code: string) => void;
}) => {
  const isUser = message.role === 'user';
  const parts = parseCodeBlocks(message.content);

  return (
    <div className={cn(
      "flex gap-3 py-4 px-4",
      isUser ? "bg-transparent" : "bg-secondary/20"
    )}>
      <div className={cn(
        "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
        isUser ? "bg-zinc-800 text-zinc-300" : "bg-black text-white"
      )}>
        {isUser ? (
          <MessageSquare className="w-4 h-4" />
        ) : (
          <Sparkles className="w-4 h-4" />
        )}
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="text-xs font-medium text-muted-foreground mb-1">
          {isUser ? 'You' : 'AI Assistant'}
        </div>
        <div className="text-sm text-foreground">
          {parts.map((part, index) => (
            part.type === 'code' ? (
              <CodeBlock 
                key={index} 
                code={part.content} 
                language={part.language || 'plaintext'}
                onInsert={onInsertCode}
              />
            ) : (
              <p key={index} className="whitespace-pre-wrap leading-relaxed">
                {part.content}
              </p>
            )
          ))}
        </div>
      </div>
    </div>
  );
};

// Quick prompts
const quickPrompts = [
  { label: "Explain code", prompt: "Explain what this code does:" },
  { label: "Find bugs", prompt: "Find potential bugs in this code:" },
  { label: "Optimize", prompt: "Suggest optimizations for this code:" },
  { label: "Add comments", prompt: "Add helpful comments to this code:" },
  { label: "Write tests", prompt: "Write unit tests for this code:" },
  { label: "Refactor", prompt: "Refactor this code to be more readable:" },
];

export const AIAssistantPanel = ({
  isOpen,
  onClose,
  currentCode,
  currentFileName,
  onInsertCode,
  className,
}: AIAssistantPanelProps) => {
  const {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    isConfigured,
    // New: Use typing indicator and scroll control
    isTyping,
    shouldScrollToBottom,
    markScrolled,
    canSend,
  } = useGroqAI();

  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive or shouldScrollToBottom is set
  useEffect(() => {
    if (scrollRef.current && shouldScrollToBottom) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      markScrolled();
    }
  }, [messages, shouldScrollToBottom, markScrolled]);

  // Also scroll when typing indicator is shown
  useEffect(() => {
    if (scrollRef.current && (isLoading || isTyping)) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [isLoading, isTyping]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen && inputRef.current && isConfigured) {
      inputRef.current.focus();
    }
  }, [isOpen, isConfigured]);

  const handleSendMessage = async () => {
    // Use canSend to prevent double-sends
    if (!input.trim() || !canSend) return;

    const message = input.trim();
    setInput("");
    
    // Include current code as context if available
    await sendMessage(message, currentCode);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        handleSendMessage();
      }
    }
  };

  const handleQuickPrompt = (prompt: string) => {
    // Prevent quick prompts while processing
    if (!canSend) return;
    
    if (!currentCode) {
      setInput(prompt + " ");
      inputRef.current?.focus();
      return;
    }
    sendMessage(`${prompt}\n\n\`\`\`\n${currentCode}\n\`\`\``);
  };

  if (!isOpen) return null;

  return (
    <>
      <div className={cn(
        "flex flex-col h-full border-l border-border bg-card",
        className
      )}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card/80 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-zinc-400" />
            <span className="font-medium text-sm">AI Assistant</span>
            <span className="text-xs text-muted-foreground px-1.5 py-0.5 bg-secondary rounded">
              Groq
            </span>
          </div>
          <div className="flex items-center gap-1">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={clearMessages}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Clear chat</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={onClose}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Close</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>

        {/* Current Context */}
        {currentFileName && (
          <div className="px-4 py-2 border-b border-border bg-secondary/30">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Code className="w-3 h-3" />
              <span>Context: <span className="text-foreground font-mono">{currentFileName}</span></span>
            </div>
          </div>
        )}

        {/* Messages */}
        <ScrollArea className="flex-1" ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <div className="w-16 h-16 rounded-full bg-black flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-2">AI Coding Assistant</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-[280px]">
                Ask me anything about your code. I can explain, debug, optimize, and help you write better code.
              </p>
              
              {/* Quick Prompts */}
              <div className="w-full">
                <p className="text-xs text-muted-foreground mb-3">Quick actions:</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {quickPrompts.slice(0, 4).map((item) => (
                    <Button
                      key={item.label}
                      variant="outline"
                      size="sm"
                      className="text-xs h-7"
                      onClick={() => handleQuickPrompt(item.prompt)}
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {messages.map((message) => (
                <ChatMessageComponent
                  key={message.id}
                  message={message}
                  onInsertCode={onInsertCode}
                />
              ))}
              {isLoading && (
                <div className="flex gap-3 py-4 px-4 bg-secondary/20">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                    <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-medium text-muted-foreground mb-1">
                      AI Assistant
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>Thinking</span>
                      <span className="animate-pulse">...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border p-3 bg-card/80 backdrop-blur-sm">
          {/* Quick Prompts Row - hide while typing/loading */}
          {messages.length > 0 && !isLoading && !isTyping && (
            <div className="flex gap-1.5 mb-2 overflow-x-auto scrollbar-none pb-1">
              {quickPrompts.map((item) => (
                <Button
                  key={item.label}
                  variant="ghost"
                  size="sm"
                  className="text-xs h-6 px-2 flex-shrink-0 bg-secondary/50 hover:bg-secondary"
                  onClick={() => handleQuickPrompt(item.prompt)}
                  disabled={!canSend}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          )}
          
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your code..."
              disabled={!canSend}
              className="flex-1 bg-secondary/50 border-border/50"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!input.trim() || !canSend}
              size="icon"
            >
              {(isLoading || isTyping) ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};
