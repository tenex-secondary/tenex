import { ChevronRight, File, Folder, Home } from "lucide-react";
import { cn } from "@/lib/utils";
import { FileNode } from "./FileTreeItem";
import { useMemo } from "react";

interface BreadcrumbsProps {
  files: FileNode[];
  activeFileId?: string;
  onNavigate?: (nodeId: string) => void;
  className?: string;
}

interface BreadcrumbItem {
  id: string;
  name: string;
  type: "folder" | "file";
}

const findPathToFile = (
  nodes: FileNode[],
  targetId: string,
  currentPath: BreadcrumbItem[] = []
): BreadcrumbItem[] | null => {
  for (const node of nodes) {
    const newPath: BreadcrumbItem[] = [
      ...currentPath,
      { id: node.id, name: node.name, type: node.type },
    ];

    if (node.id === targetId) {
      return newPath;
    }

    if (node.children) {
      const found = findPathToFile(node.children, targetId, newPath);
      if (found) return found;
    }
  }

  return null;
};

export const Breadcrumbs = ({
  files,
  activeFileId,
  onNavigate,
  className,
}: BreadcrumbsProps) => {
  const breadcrumbs = useMemo(() => {
    if (!activeFileId) return [];
    return findPathToFile(files, activeFileId) || [];
  }, [files, activeFileId]);

  if (breadcrumbs.length === 0) {
    return (
      <div
        className={cn(
          "h-7 border-b border-border bg-card/30 flex items-center px-3 text-xs text-muted-foreground",
          className
        )}
      >
        <Home className="w-3 h-3 mr-1.5" />
        <span>No file selected</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "h-7 border-b border-border bg-card/30 flex items-center px-3 text-xs overflow-x-auto",
        className
      )}
    >
      <nav className="flex items-center gap-1" aria-label="Breadcrumb">
        {breadcrumbs.map((item, index) => {
          const isLast = index === breadcrumbs.length - 1;
          const Icon = item.type === "folder" ? Folder : File;

          return (
            <div key={item.id} className="flex items-center">
              {index > 0 && (
                <ChevronRight className="w-3 h-3 mx-1 text-muted-foreground" />
              )}
              <button
                onClick={() => onNavigate?.(item.id)}
                className={cn(
                  "flex items-center gap-1 px-1 py-0.5 rounded transition-colors",
                  isLast
                    ? "text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                )}
                disabled={!onNavigate}
              >
                <Icon
                  className={cn(
                    "w-3 h-3",
                    item.type === "folder" ? "text-amber-500" : "text-blue-400"
                  )}
                />
                <span className="max-w-[120px] truncate">{item.name}</span>
              </button>
            </div>
          );
        })}
      </nav>
    </div>
  );
};
