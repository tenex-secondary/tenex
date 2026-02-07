import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useVibeCoding, VIBE_CODING_PRESETS, GeneratedFile, VibeCodingMessage, SupabaseInstructions } from "@/hooks/useVibeCoding";
import {
  Sparkles,
  Send,
  Trash2,
  X,
  Loader2,
  Copy,
  Check,
  Code,
  FileCode,
  Wand2,
  ChevronDown,
  Plus,
  Zap,
  FolderPlus,
  CheckCircle2,
  RotateCcw,
  Database,
  Server,
  ThumbsUp,
  ThumbsDown,
  MoreHorizontal,
  PenLine,
  ListTodo,
  BarChart3,
  AlertTriangle,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface VibeCodingPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentCode?: string;
  currentFileName?: string;
  onInsertCode?: (code: string, fileName?: string) => void;
  onCreateFile?: (fileName: string, code: string) => void;
  className?: string;
  initialPrompt?: string;
  onInitialPromptConsumed?: () => void;
  onGenerationComplete?: () => void; // Called when AI finishes generating code
}

// Format timestamp like Lovable: "Jan 23 at 2:32 AM"
const formatTimestamp = (date: Date): string => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[date.getMonth()];
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${month} ${day} at ${hour12}:${minutes} ${ampm}`;
};

// Supabase instructions card component - Lovable dark theme
const SupabaseInstructionsCard = ({
  instructions,
}: {
  instructions: SupabaseInstructions;
}) => {
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  const handleCopySql = async () => {
    if (instructions.sql) {
      await navigator.clipboard.writeText(instructions.sql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="border rounded-xl overflow-hidden my-3 border-amber-500/30 bg-amber-500/5">
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-amber-500/10">
          <CollapsibleTrigger className="flex items-center gap-2 hover:text-amber-300 transition-colors">
            <Database className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-medium text-amber-400">
              Backend Setup Required
            </span>
            <Badge className="text-xs bg-amber-500/20 text-amber-400 border-amber-500/30">
              Supabase
            </Badge>
            <ChevronDown className={cn(
              "h-4 w-4 transition-transform text-zinc-500",
              isExpanded && "rotate-180"
            )} />
          </CollapsibleTrigger>
          {instructions.sql && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs hover:bg-zinc-800"
                    onClick={handleCopySql}
                  >
                    {copied ? (
                      <Check className="h-3 w-3 text-green-400 mr-1" />
                    ) : (
                      <Copy className="h-3 w-3 mr-1" />
                    )}
                    Copy SQL
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Copy all SQL migrations</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        <CollapsibleContent>
          <div className="p-4 space-y-4">
            <div className="flex items-start gap-2 text-sm text-zinc-400 bg-zinc-900/50 p-3 rounded-lg">
              <Server className="h-4 w-4 mt-0.5 text-amber-400" />
              <span>
                This feature requires database setup. Follow the instructions below to configure your Supabase backend.
              </span>
            </div>
            
            {instructions.sql && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
                  <Database className="h-3 w-3" />
                  SQL Migration
                </div>
                <div className="relative rounded-lg overflow-hidden border border-zinc-800 bg-zinc-950">
                  <div className="flex items-center justify-between px-3 py-2 bg-zinc-900 border-b border-zinc-800">
                    <span className="text-xs text-zinc-500 font-mono">sql</span>
                  </div>
                  <pre className="p-4 text-xs overflow-x-auto max-h-[300px] overflow-y-auto">
                    <code className="text-green-400">{instructions.sql}</code>
                  </pre>
                </div>
              </div>
            )}

            <div className="text-xs text-zinc-500 space-y-2 pt-3 border-t border-zinc-800">
              <p className="font-medium text-zinc-300">Quick Setup:</p>
              <ol className="list-decimal list-inside space-y-1.5 pl-1">
                <li>Go to your <span className="text-amber-400">Supabase Dashboard</span></li>
                <li>Open <span className="text-amber-400">SQL Editor</span> → New Query</li>
                <li>Paste the SQL above and click <span className="text-amber-400">Run</span></li>
                <li>Regenerate types: <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-[10px]">npx supabase gen types typescript</code></li>
              </ol>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

// Generated file card component - Lovable dark theme
const GeneratedFileCard = ({
  file,
  onInsert,
  onCreateFile,
  isApplied,
  onMarkApplied,
}: {
  file: GeneratedFile;
  onInsert?: (code: string) => void;
  onCreateFile?: (fileName: string, code: string) => void;
  isApplied?: boolean;
  onMarkApplied?: () => void;
}) => {
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(!isApplied);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(file.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cn(
      "border rounded-xl overflow-hidden my-3 transition-all",
      isApplied 
        ? "border-green-500/30 bg-green-500/5" 
        : "border-zinc-800 bg-zinc-900/50"
    )}>
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <div className={cn(
          "flex items-center justify-between px-4 py-3 border-b border-zinc-800",
          isApplied ? "bg-green-500/10" : "bg-zinc-900"
        )}>
          <CollapsibleTrigger className="flex items-center gap-2 hover:text-zinc-300 transition-colors">
            {isApplied ? (
              <CheckCircle2 className="h-4 w-4 text-green-400" />
            ) : (
              <FileCode className="h-4 w-4 text-zinc-400" />
            )}
            <span className={cn(
              "text-sm font-medium",
              isApplied ? "text-green-400" : "text-zinc-200"
            )}>
              {file.fileName}
            </span>
            <Badge variant="outline" className="text-xs ml-1 border-zinc-700 text-zinc-400">
              {file.language}
            </Badge>
            {isApplied && (
              <Badge className="text-xs bg-green-500/20 text-green-400 border-green-500/30">
                Applied
              </Badge>
            )}
            <ChevronDown
              className={cn(
                "h-4 w-4 text-zinc-500 transition-transform",
                isExpanded && "rotate-180"
              )}
            />
          </CollapsibleTrigger>
          <div className="flex items-center gap-1">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 hover:bg-zinc-800"
                    onClick={handleCopy}
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-green-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-zinc-400" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Copy code</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            {onInsert && !isApplied && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 hover:bg-zinc-800"
                      onClick={() => onInsert(file.code)}
                    >
                      <Code className="h-3.5 w-3.5 text-zinc-400" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Insert into editor</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {onCreateFile && !isApplied && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-green-400 hover:text-green-300 hover:bg-zinc-800"
                      onClick={() => onCreateFile(file.fileName, file.code)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Create as new file</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
        <CollapsibleContent>
          <div className="px-4 py-3 text-xs text-zinc-400 bg-zinc-900/30 border-b border-zinc-800">
            {file.explanation}
          </div>
          <pre className="p-4 overflow-x-auto max-h-[300px] bg-zinc-950">
            <code className="text-zinc-300 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
              {file.code}
            </code>
          </pre>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

// Message component for vibe coding - Lovable style
const VibeCodingMessageComponent = ({
  message,
  onInsertCode,
  onCreateFile,
  appliedFiles,
  onApplyFile,
  onApplyAllFiles,
}: {
  message: VibeCodingMessage;
  onInsertCode?: (code: string) => void;
  onCreateFile?: (fileName: string, code: string) => void;
  appliedFiles: Set<string>;
  onApplyFile: (fileKey: string) => void;
  onApplyAllFiles: (files: GeneratedFile[]) => void;
}) => {
  const isUser = message.role === "user";
  const hasFiles = message.generatedFiles && message.generatedFiles.length > 0;
  const hasSupabaseInstructions = message.supabaseInstructions?.hasBackendRequirements;
  const allFilesApplied = hasFiles && message.generatedFiles!.every(
    (_, index) => appliedFiles.has(`${message.id}-${index}`)
  );
  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState<boolean | null>(null);

  const handleCopyMessage = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUser) {
    return (
      <div className="px-5 py-4">
        {/* Timestamp centered */}
        <div className="flex items-center justify-center mb-3">
          <span className="text-[11px] text-zinc-600">
            {formatTimestamp(message.timestamp)}
          </span>
        </div>
        {/* User message bubble - right aligned */}
        <div className="flex justify-end">
          <div className="bg-zinc-800 rounded-2xl px-4 py-2.5 max-w-[85%]">
            <p className="text-sm text-zinc-100 whitespace-pre-wrap">
              {message.content}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // AI Message
  return (
    <div className="px-5 py-4">
      {/* Timestamp centered */}
      <div className="flex items-center justify-center mb-3">
        <span className="text-[11px] text-zinc-600">
          {formatTimestamp(message.timestamp)}
        </span>
      </div>

      {/* AI Response */}
      <div className="space-y-3">
        <div className="text-sm text-zinc-200 leading-relaxed">
          {hasFiles ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-sm text-zinc-400">
                  <Sparkles className="h-4 w-4 text-zinc-400" />
                  <span>Generated {message.generatedFiles!.length} file(s)</span>
                </div>
                {!allFilesApplied && message.generatedFiles!.length > 1 && onCreateFile && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1.5 bg-zinc-800/50 border-zinc-700 hover:border-zinc-600 text-zinc-300"
                    onClick={() => onApplyAllFiles(message.generatedFiles!)}
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    Apply All Files
                  </Button>
                )}
                {allFilesApplied && (
                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    All Applied
                  </Badge>
                )}
              </div>
              {message.generatedFiles!.map((file, index) => {
                const fileKey = `${message.id}-${index}`;
                const isApplied = appliedFiles.has(fileKey);
                return (
                  <GeneratedFileCard
                    key={index}
                    file={file}
                    onInsert={onInsertCode}
                    onCreateFile={onCreateFile ? (fileName, code) => {
                      onCreateFile(fileName, code);
                      onApplyFile(fileKey);
                    } : undefined}
                    isApplied={isApplied}
                    onMarkApplied={() => onApplyFile(fileKey)}
                  />
                );
              })}
              
              {/* Supabase Instructions Section */}
              {hasSupabaseInstructions && message.supabaseInstructions && (
                <SupabaseInstructionsCard instructions={message.supabaseInstructions} />
              )}
            </>
          ) : (
            <div className="space-y-2">
              {message.content.split('\n').map((line, i) => (
                <p key={i} className="mb-1 last:mb-0 text-zinc-200">{line || '\u00A0'}</p>
              ))}
              
              {/* Show Supabase instructions even if no files generated */}
              {hasSupabaseInstructions && message.supabaseInstructions && (
                <SupabaseInstructionsCard instructions={message.supabaseInstructions} />
              )}
            </div>
          )}
        </div>

        {/* Reaction buttons - Lovable style */}
        <div className="flex items-center gap-1 pt-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "h-7 w-7 p-0 rounded-lg hover:bg-zinc-800",
                    liked === true && "text-zinc-100 bg-zinc-700"
                  )}
                  onClick={() => setLiked(liked === true ? null : true)}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Helpful</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "h-7 w-7 p-0 rounded-lg hover:bg-zinc-800",
                    liked === false && "text-red-400 bg-red-400/10"
                  )}
                  onClick={() => setLiked(liked === false ? null : false)}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Not helpful</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 rounded-lg hover:bg-zinc-800"
                  onClick={handleCopyMessage}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-green-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy message</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 rounded-lg hover:bg-zinc-800"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="bg-zinc-900 border-zinc-800">
              <DropdownMenuItem className="text-xs hover:bg-zinc-800">
                <RotateCcw className="h-3.5 w-3.5 mr-2" />
                Regenerate response
              </DropdownMenuItem>
              <DropdownMenuItem className="text-xs hover:bg-zinc-800">
                <Code className="h-3.5 w-3.5 mr-2" />
                View raw output
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
};

export const VibeCodingPanel = ({
  isOpen,
  onClose,
  currentCode,
  currentFileName,
  onInsertCode,
  onCreateFile,
  className,
  initialPrompt,
  onInitialPromptConsumed,
  onGenerationComplete,
}: VibeCodingPanelProps) => {
  const [input, setInput] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [appliedFiles, setAppliedFiles] = useState<Set<string>>(new Set());
  const [hasProcessedInitialPrompt, setHasProcessedInitialPrompt] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { 
    messages, 
    isLoading, 
    error, 
    generateCode, 
    clearMessages, 
    isConfigured,
    // New: Use typing indicator and auto-scroll from hook
    isTyping,
    shouldScrollToBottom,
    markScrolled,
  } = useVibeCoding();

  // Auto-scroll to bottom on new messages or when shouldScrollToBottom is true
  useEffect(() => {
    if (scrollRef.current && shouldScrollToBottom) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      markScrolled(); // Tell the hook we've handled the scroll
    }
  }, [messages, shouldScrollToBottom, markScrolled]);

  // Also scroll when loading state changes (streaming)
  useEffect(() => {
    if (scrollRef.current && (isLoading || isTyping)) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [isLoading, isTyping]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isOpen]);

  // Handle initial prompt from dashboard - auto-submit when provided
  useEffect(() => {
    if (
      initialPrompt &&
      isOpen &&
      !hasProcessedInitialPrompt &&
      !isLoading &&
      isConfigured
    ) {
      setHasProcessedInitialPrompt(true);
      
      // Auto-submit the initial prompt
      const submitInitialPrompt = async () => {
        const result = await generateCode(initialPrompt, currentCode);
        
        // Auto-apply all generated files immediately
        if (result && result.files.length > 0 && onCreateFile) {
          result.files.forEach((file, index) => {
            onCreateFile(file.fileName, file.code);
            handleApplyFile(`${result.messageId}-${index}`);
          });
          // Trigger preview when generation completes
          onGenerationComplete?.();
        }
        
        // Notify parent that the prompt has been consumed
        onInitialPromptConsumed?.();
      };
      
      submitInitialPrompt();
    }
  }, [initialPrompt, isOpen, hasProcessedInitialPrompt, isLoading, isConfigured]);

  // Reset the processed flag when initialPrompt changes to a new value
  useEffect(() => {
    if (!initialPrompt) {
      setHasProcessedInitialPrompt(false);
    }
  }, [initialPrompt]);

  // Track applied files
  const handleApplyFile = (fileKey: string) => {
    setAppliedFiles(prev => new Set([...prev, fileKey]));
  };

  const handleApplyAllFiles = (files: GeneratedFile[]) => {
    if (!onCreateFile) return;
    
    files.forEach((file, index) => {
      onCreateFile(file.fileName, file.code);
    });
    
    // Mark all as applied - we need the message ID from context
    // This is handled in the message component
  };

  const handleClearMessages = () => {
    clearMessages();
    setAppliedFiles(new Set());
  };

  const handleSend = async () => {
    const message = input.trim();
    // Prevent sending if empty, already loading, or typing indicator is shown
    if (!message || isLoading || isTyping) return;

    setInput("");
    setSelectedPreset(null);
    
    // Generate code
    const result = await generateCode(message, currentCode);
    
    // Auto-apply all generated files immediately
    if (result && result.files.length > 0 && onCreateFile) {
      result.files.forEach((file, index) => {
        onCreateFile(file.fileName, file.code);
        handleApplyFile(`${result.messageId}-${index}`);
      });
      // Trigger preview when generation completes
      onGenerationComplete?.();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Prevent sending on Enter if already loading or typing
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && !isTyping) {
        handleSend();
      }
    }
  };

  const handlePresetClick = (index: number) => {
    const preset = VIBE_CODING_PRESETS[index];
    setSelectedPreset(index);
    setInput(preset.prompt);
    textareaRef.current?.focus();
  };

  if (!isOpen) return null;

  // Quick suggestion buttons - Lovable style
  const quickSuggestions = [
    { label: "Add authentication", icon: "🔐" },
    { label: "Create API endpoint", icon: "🔌" },
    { label: "Build dashboard", icon: "📊" },
    { label: "Add dark mode", icon: "🌙" },
  ];

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-[#0d0d0d]",
        className
      )}
    >
      {/* Context indicator - removed as it's not in Lovable style */}

      {/* Messages area */}
      <ScrollArea className="flex-1" ref={scrollRef}>
        {!isConfigured ? (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center">
            <div className="p-4 rounded-full bg-amber-500/10 mb-4">
              <AlertTriangle className="h-8 w-8 text-amber-500" />
            </div>
            <h4 className="text-lg font-semibold mb-2 text-zinc-100">API Key Required</h4>
            <p className="text-sm text-zinc-400 mb-4 max-w-[300px]">
              To use Tenex AI, you need to configure a Groq API key.
            </p>
            <div className="bg-zinc-900 rounded-xl p-4 text-left max-w-[320px] border border-zinc-800">
              <p className="text-xs font-medium mb-2 text-zinc-300">Setup steps:</p>
              <ol className="text-xs text-zinc-500 space-y-1 list-decimal list-inside">
                <li>Get a free API key at <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="text-zinc-300 hover:underline">console.groq.com/keys</a></li>
                <li>Create a <code className="bg-zinc-800 px-1 rounded">.env</code> file in your project root</li>
                <li>Add: <code className="bg-zinc-800 px-1 rounded">VITE_GROQ_API_KEY=your_key</code></li>
                <li>Restart the dev server</li>
              </ol>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-black flex items-center justify-center mb-6 shadow-lg shadow-black/20">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <h4 className="text-xl font-semibold mb-2 text-zinc-100">What would you like to build?</h4>
            <p className="text-sm text-zinc-500 mb-8 max-w-[300px]">
              Describe your idea and I'll generate production-ready code for you.
            </p>
            
            {/* Quick suggestion buttons - Lovable style */}
            <div className="flex flex-wrap justify-center gap-2 max-w-[360px]">
              {quickSuggestions.map((suggestion, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  className="h-9 px-4 rounded-full bg-zinc-900 border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800 text-zinc-300 text-xs gap-2"
                  onClick={() => {
                    setInput(suggestion.label);
                    textareaRef.current?.focus();
                  }}
                >
                  <span>{suggestion.icon}</span>
                  {suggestion.label}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            {messages.map((message) => (
              <VibeCodingMessageComponent
                key={message.id}
                message={message}
                onInsertCode={onInsertCode}
                onCreateFile={onCreateFile}
                appliedFiles={appliedFiles}
                onApplyFile={handleApplyFile}
                onApplyAllFiles={(files) => {
                  if (!onCreateFile) return;
                  files.forEach((file, index) => {
                    onCreateFile(file.fileName, file.code);
                    handleApplyFile(`${message.id}-${index}`);
                  });
                }}
              />
            ))}
            {/* Typing/Loading indicator */}
            {(isLoading || isTyping) && (
              <div className="py-6 px-5 bg-[#0a0a0a]">
                <div className="flex items-center justify-center mb-4">
                  <span className="text-xs text-zinc-500">Just now</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-black flex items-center justify-center">
                    <Loader2 className="h-4 w-4 text-white animate-spin" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-sm text-zinc-300">
                      {isTyping ? 'Typing...' : 'Generating code...'}
                    </span>
                    <span className="text-xs text-zinc-500">
                      {isTyping ? 'AI is composing a response' : 'Creating production-ready components'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Error display */}
      {error && (
        <div className="px-4 py-3 bg-red-500/10 border-t border-red-500/20 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <p className="text-xs text-red-400">{error}</p>
        </div>
      )}

      {/* Quick suggestions - Lovable style (appears above input when there are messages) */}
      {!isLoading && !isTyping && messages.length > 0 && (
        <div className="px-4 py-3 border-t border-zinc-800/50">
          <div className="flex flex-wrap gap-2">
            {VIBE_CODING_PRESETS.slice(0, 3).map((preset, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                className="h-8 px-4 rounded-full bg-zinc-900 border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800 text-zinc-400 text-xs"
                onClick={() => handlePresetClick(index)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Input area - Lovable style with integrated toolbar */}
      <div className="p-3 bg-[#0d0d0d]">
        <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
          {/* Input field */}
          <div className="px-3 pt-2.5 pb-1">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Tenex..."
              className="min-h-[32px] max-h-[80px] resize-none bg-transparent border-0 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:ring-0 focus-visible:ring-offset-0 p-0"
              disabled={isLoading}
            />
          </div>
          
          {/* Bottom toolbar - inside the input container */}
          <div className="flex items-center justify-between px-2 pb-2">
            <div className="flex items-center gap-0.5">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Add context</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <div className="h-4 w-px bg-zinc-700 mx-1" />
              
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 text-xs gap-1"
              >
                <PenLine className="h-3 w-3" />
                <span className="hidden sm:inline">Visual edits</span>
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 text-xs gap-1"
              >
                <ListTodo className="h-3 w-3" />
                <span className="hidden sm:inline">Plan</span>
              </Button>
            </div>
            
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
              >
                <BarChart3 className="h-3.5 w-3.5" />
              </Button>
              
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading || isTyping}
                size="icon"
                className="h-7 w-7 rounded-full bg-black hover:bg-zinc-800 disabled:bg-zinc-700 disabled:text-zinc-500 shrink-0"
              >
                {(isLoading || isTyping) ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VibeCodingPanel;
