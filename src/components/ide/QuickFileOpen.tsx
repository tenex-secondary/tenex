import { useState, useEffect, useMemo, useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { File, Folder, Search, CornerDownLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { FileNode } from "./FileTreeItem";

interface QuickFileOpenProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  files: FileNode[];
  recentFiles?: string[];
  onFileSelect: (file: FileNode) => void;
}

interface FlatFile {
  node: FileNode;
  path: string;
}

const flattenFiles = (nodes: FileNode[], parentPath = ""): FlatFile[] => {
  const result: FlatFile[] = [];

  for (const node of nodes) {
    const currentPath = parentPath ? `${parentPath}/${node.name}` : node.name;

    if (node.type === "file") {
      result.push({ node, path: currentPath });
    }

    if (node.children) {
      result.push(...flattenFiles(node.children, currentPath));
    }
  }

  return result;
};

const fuzzyMatch = (query: string, text: string): { matches: boolean; score: number } => {
  if (!query) return { matches: true, score: 0 };

  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();

  // Exact match gets highest score
  if (textLower === queryLower) return { matches: true, score: 100 };

  // Starts with query
  if (textLower.startsWith(queryLower)) return { matches: true, score: 80 };

  // Contains query
  if (textLower.includes(queryLower)) return { matches: true, score: 60 };

  // Fuzzy match
  let queryIndex = 0;
  let score = 0;
  let lastMatchIndex = -1;

  for (let i = 0; i < textLower.length && queryIndex < queryLower.length; i++) {
    if (textLower[i] === queryLower[queryIndex]) {
      score += 10;
      // Consecutive matches get bonus
      if (lastMatchIndex === i - 1) {
        score += 5;
      }
      lastMatchIndex = i;
      queryIndex++;
    }
  }

  return {
    matches: queryIndex === queryLower.length,
    score,
  };
};

export const QuickFileOpen = ({
  open,
  onOpenChange,
  files,
  recentFiles = [],
  onFileSelect,
}: QuickFileOpenProps) => {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const flatFiles = useMemo(() => flattenFiles(files), [files]);

  const filteredFiles = useMemo(() => {
    if (!query.trim()) {
      // Show recent files first, then all files
      const recentSet = new Set(recentFiles);
      const recent = flatFiles.filter((f) => recentSet.has(f.node.id));
      const others = flatFiles.filter((f) => !recentSet.has(f.node.id));
      return [...recent, ...others].slice(0, 20);
    }

    return flatFiles
      .map((file) => {
        const nameMatch = fuzzyMatch(query, file.node.name);
        const pathMatch = fuzzyMatch(query, file.path);
        const bestScore = Math.max(nameMatch.score, pathMatch.score);
        return {
          ...file,
          matches: nameMatch.matches || pathMatch.matches,
          score: bestScore,
        };
      })
      .filter((file) => file.matches)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
  }, [query, flatFiles, recentFiles]);

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Reset query when dialog opens
  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [open]);

  const handleSelect = useCallback(
    (file: FlatFile) => {
      onFileSelect(file.node);
      onOpenChange(false);
    },
    [onFileSelect, onOpenChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredFiles.length - 1 ? prev + 1 : prev
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
          break;
        case "Enter":
          e.preventDefault();
          if (filteredFiles[selectedIndex]) {
            handleSelect(filteredFiles[selectedIndex]);
          }
          break;
        case "Escape":
          e.preventDefault();
          onOpenChange(false);
          break;
      }
    },
    [filteredFiles, selectedIndex, handleSelect, onOpenChange]
  );

  const getFileIcon = (filename: string) => {
    const ext = filename.split(".").pop()?.toLowerCase();
    const iconColors: Record<string, string> = {
      tsx: "text-blue-400",
      ts: "text-blue-400",
      jsx: "text-yellow-400",
      js: "text-yellow-400",
      css: "text-pink-400",
      json: "text-orange-400",
      html: "text-orange-500",
      md: "text-gray-400",
    };
    return iconColors[ext || ""] || "text-muted-foreground";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search files by name..."
            className="border-0 shadow-none focus-visible:ring-0 h-8 px-0 text-sm"
            autoFocus
          />
          <kbd className="hidden sm:inline-flex h-5 items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
            <CornerDownLeft className="w-3 h-3" />
          </kbd>
        </div>

        <ScrollArea className="max-h-[300px]">
          {filteredFiles.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No files found
            </div>
          ) : (
            <div className="py-1">
              {filteredFiles.map((file, index) => (
                <button
                  key={file.node.id}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors",
                    index === selectedIndex
                      ? "bg-primary/10 text-foreground"
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                  onClick={() => handleSelect(file)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <File className={cn("w-4 h-4 shrink-0", getFileIcon(file.node.name))} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{file.node.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {file.path}
                    </div>
                  </div>
                  {recentFiles.includes(file.node.id) && (
                    <span className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                      recent
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="flex items-center justify-between gap-4 px-3 py-2 border-t border-border bg-muted/30 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-secondary rounded text-[10px]">↑↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-secondary rounded text-[10px]">↵</kbd>
              open
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-secondary rounded text-[10px]">esc</kbd>
              close
            </span>
          </div>
          <span>{filteredFiles.length} files</span>
        </div>
      </DialogContent>
    </Dialog>
  );
};
