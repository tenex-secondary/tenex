import { cn } from "@/lib/utils";
import { GitBranch } from "lucide-react";

interface VSCodeStatusBarProps {
  filename?: string;
  line?: number;
  column?: number;
  className?: string;
  onGoToLine?: () => void;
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
    py: "Python",
  };

  return languages[ext || ""] || "Plain Text";
};

export const VSCodeStatusBar = ({
  filename,
  line = 1,
  column = 1,
  className,
  onGoToLine,
}: VSCodeStatusBarProps) => {
  const language = getLanguageDisplay(filename);

  return (
    <div
      className={cn(
        "h-7 bg-card/50 border-t border-border flex items-center justify-between px-3 text-xs text-muted-foreground select-none",
        className
      )}
    >
      {/* Left side */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <GitBranch className="w-3.5 h-3.5" />
          <span>main</span>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        <button 
          className="hover:text-foreground transition-colors"
          onClick={onGoToLine}
          title="Go to Line"
        >
          Ln {line}, Col {column}
        </button>

        <span>UTF-8</span>

        <span className="text-primary">{language}</span>
      </div>
    </div>
  );
};
