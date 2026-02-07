import { useState } from "react";
import { 
  ChevronRight, 
  ChevronDown, 
  FileJson, 
  FileCode2, 
  FileType,
  FolderClosed,
  FolderOpen,
  FileImage,
  FileCog,
  FileText,
  MoreHorizontal,
  Trash2,
  Edit2,
  File,
  Folder
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Input } from "@/components/ui/input";

export interface FileNode {
  id: string;
  name: string;
  type: "file" | "folder";
  content?: string;
  children?: FileNode[];
  parentId?: string;
}

// Get file icon based on extension - VS Code style
const getFileIcon = (filename: string) => {
  const ext = filename.split('.').pop()?.toLowerCase();
  const name = filename.toLowerCase();
  
  // Special files
  if (name === 'package.json') return <FileJson className="w-4 h-4 text-green-400" />;
  if (name === 'tsconfig.json' || name === 'jsconfig.json') return <FileCog className="w-4 h-4 text-blue-400" />;
  if (name === '.gitignore' || name === '.env') return <FileCog className="w-4 h-4 text-gray-400" />;
  if (name === 'readme.md') return <FileText className="w-4 h-4 text-blue-300" />;
  
  switch (ext) {
    case 'tsx':
    case 'jsx':
      return <FileCode2 className="w-4 h-4 text-blue-400" />;
    case 'ts':
      return <FileCode2 className="w-4 h-4 text-blue-500" />;
    case 'js':
      return <FileCode2 className="w-4 h-4 text-yellow-400" />;
    case 'json':
      return <FileJson className="w-4 h-4 text-yellow-300" />;
    case 'css':
    case 'scss':
    case 'sass':
      return <FileType className="w-4 h-4 text-pink-400" />;
    case 'html':
      return <FileCode2 className="w-4 h-4 text-orange-400" />;
    case 'md':
      return <FileText className="w-4 h-4 text-blue-300" />;
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'svg':
      return <FileImage className="w-4 h-4 text-purple-400" />;
    case 'py':
      return <FileCode2 className="w-4 h-4 text-yellow-500" />;
    default:
      return <FileText className="w-4 h-4 text-gray-400" />;
  }
};

interface VSCodeFileTreeItemProps {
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
  onMoveNode?: (nodeId: string, targetFolderId: string | null) => void;
  onDragStart?: (nodeId: string) => void;
  onDragEnd?: () => void;
  draggingNodeId?: string | null;
}

export const VSCodeFileTreeItem = ({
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
  onMoveNode,
  onDragStart,
  onDragEnd,
  draggingNodeId,
}: VSCodeFileTreeItemProps) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(node.name);
  const [isDragOver, setIsDragOver] = useState(false);
  const isOpen = expandedFolders.has(node.id);
  const isActive = activeFileId === node.id;
  const isDragging = draggingNodeId === node.id;

  const handleClick = () => {
    if (node.type === "folder") {
      onToggleFolder(node.id);
    } else {
      onFileClick(node);
    }
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("text/plain", node.id);
    e.dataTransfer.effectAllowed = "move";
    onDragStart?.(node.id);
  };

  const handleDragEnd = () => {
    onDragEnd?.();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (node.type === "folder" && draggingNodeId !== node.id) {
      e.dataTransfer.dropEffect = "move";
      setIsDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    
    const draggedNodeId = e.dataTransfer.getData("text/plain");
    if (draggedNodeId && draggedNodeId !== node.id && node.type === "folder") {
      onMoveNode?.(draggedNodeId, node.id);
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

  return (
    <div>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className={cn(
              "group flex items-center h-7 text-sm cursor-pointer select-none rounded-md mx-1 transition-all",
              isActive
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
              isDragging && "opacity-50",
              isDragOver && node.type === "folder" && "bg-primary/20 ring-1 ring-primary/50"
            )}
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
            onClick={handleClick}
            draggable={!isRenaming}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {/* Chevron for folders */}
            <span className="w-4 h-4 flex items-center justify-center shrink-0">
              {node.type === "folder" && (
                isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )
              )}
            </span>
            
            {/* Icon */}
            <span className="w-4 h-4 flex items-center justify-center shrink-0 mr-1.5">
              {node.type === "folder" ? (
                isOpen ? (
                  <FolderOpen className="w-4 h-4 text-amber-500" />
                ) : (
                  <FolderClosed className="w-4 h-4 text-amber-500/70" />
                )
              ) : (
                getFileIcon(node.name)
              )}
            </span>

            {/* Name */}
            {isRenaming ? (
              <Input
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onBlur={handleRenameSubmit}
                onKeyDown={handleRenameKeyDown}
                className="h-5 py-0 px-1 text-sm"
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className="truncate flex-1">{node.name}</span>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-48">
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
          <ContextMenuItem 
            onClick={() => {
              setRenameValue(node.name);
              setIsRenaming(true);
            }}
          >
            <Edit2 className="w-4 h-4 mr-2" />
            Rename
          </ContextMenuItem>
          <ContextMenuItem 
            onClick={() => onDelete(node.id)} 
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      {/* Children */}
      {node.type === "folder" && isOpen && node.children && (
        <div>
          {node.children
            .sort((a, b) => {
              if (a.type === b.type) return a.name.localeCompare(b.name);
              return a.type === "folder" ? -1 : 1;
            })
            .map((child) => (
              <VSCodeFileTreeItem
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
                onMoveNode={onMoveNode}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
                draggingNodeId={draggingNodeId}
              />
            ))}
        </div>
      )}
    </div>
  );
};
