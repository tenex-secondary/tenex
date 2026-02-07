import { cn } from "@/lib/utils";
import { GitBranch, FileCode, Indent } from "lucide-react";

interface StatusBarProps {
  filename?: string;
  line?: number;
  column?: number;
  language?: string;
  encoding?: string;
  indentSize?: number;
  indentType?: "spaces" | "tabs";
  className?: string;
}

const getLanguageDisplay = (filename?: string): string => {
  if (!filename) return "Plain Text";

  const ext = filename.split(".").pop()?.toLowerCase();
  const languages: Record<string, string> = {
    tsx: "TypeScript React",
    ts: "TypeScript",
    jsx: "JavaScript React",
    js: "JavaScript",
    css: "CSS",
    scss: "SCSS",
    json: "JSON",
    html: "HTML",
    md: "Markdown",
    yml: "YAML",
    yaml: "YAML",
    py: "Python",
    rs: "Rust",
    go: "Go",
    java: "Java",
    cpp: "C++",
    c: "C",
    rb: "Ruby",
    php: "PHP",
    sh: "Shell",
    sql: "SQL",
    graphql: "GraphQL",
    vue: "Vue",
    svelte: "Svelte",
  };

  return languages[ext || ""] || "Plain Text";
};

export const StatusBar = ({
  filename,
  line = 1,
  column = 1,
  encoding = "UTF-8",
  indentSize = 2,
  indentType = "spaces",
  className,
}: StatusBarProps) => {
  const language = getLanguageDisplay(filename);

  return (
    <div
      className={cn(
        "h-6 border-t border-border bg-card/50 flex items-center justify-between px-3 text-xs text-muted-foreground",
        className
      )}
    >
      {/* Left side */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <GitBranch className="w-3 h-3" />
          <span>main</span>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        <button
          className="hover:text-foreground transition-colors"
          title="Go to line"
        >
          Ln {line}, Col {column}
        </button>

        <button
          className="hover:text-foreground transition-colors flex items-center gap-1"
          title="Select indentation"
        >
          <Indent className="w-3 h-3" />
          {indentType === "spaces" ? `Spaces: ${indentSize}` : "Tabs"}
        </button>

        <button
          className="hover:text-foreground transition-colors"
          title="Select encoding"
        >
          {encoding}
        </button>

        <button
          className="hover:text-foreground transition-colors flex items-center gap-1"
          title="Select language mode"
        >
          <FileCode className="w-3 h-3" />
          {language}
        </button>
      </div>
    </div>
  );
};
