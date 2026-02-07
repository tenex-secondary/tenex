import { useState } from "react";
import { File, Folder, FolderOpen, ChevronRight, ChevronDown, MoreHorizontal, Trash2, Edit2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";

export interface FileNode {
  id: string;
  name: string;
  type: "file" | "folder";
  content?: string;
  children?: FileNode[];
  parentId?: string;
}

interface FileTreeItemProps {
  node: FileNode;
  depth: number;
  activeFileId?: string;
  expandedFolders: Set<string>;
  onFileClick: (node: FileNode) => void;
  onToggleFolder: (nodeId: string) => void;
  onCreateFile: (parentId: string | null) => void;
  onCreateFolder: (parentId: string | null) => void;
  onRename: (nodeId: string, newName: string) => void;
  onDelete: (nodeId: string) => void;
}

export const FileTreeItem = ({
  node,
  depth,
  activeFileId,
  expandedFolders,
  onFileClick,
  onToggleFolder,
  onCreateFile,
  onCreateFolder,
  onRename,
  onDelete,
}: FileTreeItemProps) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(node.name);
  const isOpen = expandedFolders.has(node.id);
  const isActive = activeFileId === node.id;

  const handleClick = () => {
    if (node.type === "folder") {
      onToggleFolder(node.id);
    } else {
      onFileClick(node);
    }
  };

  const handleRenameSubmit = () => {
    if (renameValue.trim() && renameValue !== node.name) {
      onRename(node.id, renameValue.trim());
    }
    setIsRenaming(false);
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleRenameSubmit();
    } else if (e.key === "Escape") {
      setRenameValue(node.name);
      setIsRenaming(false);
    }
  };

  const contextMenuContent = (
    <>
      {node.type === "folder" && (
        <>
          <ContextMenuItem onClick={() => onCreateFile(node.id)}>
            <File className="w-4 h-4 mr-2" />
            New File
          </ContextMenuItem>
          <ContextMenuItem onClick={() => onCreateFolder(node.id)}>
            <Folder className="w-4 h-4 mr-2" />
            New Folder
          </ContextMenuItem>
          <ContextMenuSeparator />
        </>
      )}
      <ContextMenuItem onClick={() => {
        setRenameValue(node.name);
        setIsRenaming(true);
      }}>
        <Edit2 className="w-4 h-4 mr-2" />
        Rename
      </ContextMenuItem>
      <ContextMenuItem onClick={() => onDelete(node.id)} className="text-destructive focus:text-destructive">
        <Trash2 className="w-4 h-4 mr-2" />
        Delete
      </ContextMenuItem>
    </>
  );

  return (
    <div>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className={cn(
              "group flex items-center gap-1 px-2 py-1 text-sm rounded-md cursor-pointer transition-colors",
              isActive
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
            )}
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
            onClick={handleClick}
          >
            {node.type === "folder" && (
              <span className="w-4 h-4 flex items-center justify-center shrink-0">
                {isOpen ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
              </span>
            )}
            
            {node.type === "folder" ? (
              isOpen ? (
                <FolderOpen className="w-4 h-4 text-amber-500 shrink-0" />
              ) : (
                <Folder className="w-4 h-4 text-amber-500/70 shrink-0" />
              )
            ) : (
              <File className="w-4 h-4 text-blue-400 shrink-0 ml-4" />
            )}

            {isRenaming ? (
              <Input
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onBlur={handleRenameSubmit}
                onKeyDown={handleRenameKeyDown}
                className="h-5 py-0 px-1 text-sm bg-background"
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className="truncate flex-1">{node.name}</span>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <button className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-secondary rounded transition-opacity">
                  <MoreHorizontal className="w-3 h-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {node.type === "folder" && (
                  <>
                    <DropdownMenuItem onClick={() => onCreateFile(node.id)}>
                      <File className="w-4 h-4 mr-2" />
                      New File
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onCreateFolder(node.id)}>
                      <Folder className="w-4 h-4 mr-2" />
                      New Folder
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem onClick={() => {
                  setRenameValue(node.name);
                  setIsRenaming(true);
                }}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete(node.id)} className="text-destructive focus:text-destructive">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-40">
          {contextMenuContent}
        </ContextMenuContent>
      </ContextMenu>

      {node.type === "folder" && isOpen && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              activeFileId={activeFileId}
              expandedFolders={expandedFolders}
              onFileClick={onFileClick}
              onToggleFolder={onToggleFolder}
              onCreateFile={onCreateFile}
              onCreateFolder={onCreateFolder}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};
