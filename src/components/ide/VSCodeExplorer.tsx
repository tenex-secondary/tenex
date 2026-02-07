import { useState, useCallback } from "react";
import { ChevronDown, ChevronRight, Plus, FolderPlus, MoreHorizontal, RefreshCw } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { VSCodeFileTreeItem, FileNode } from "./VSCodeFileTreeItem";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface VSCodeExplorerProps {
  files: FileNode[];
  activeFileId?: string;
  projectName?: string;
  onFileSelect: (node: FileNode) => void;
  onFilesChange: (files: FileNode[]) => void;
}

export const VSCodeExplorer = ({ 
  files, 
  activeFileId, 
  projectName = "PROJECT",
  onFileSelect, 
  onFilesChange 
}: VSCodeExplorerProps) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(["1"]));
  const [isExplorerExpanded, setIsExplorerExpanded] = useState(true);
  const [createDialog, setCreateDialog] = useState<{ open: boolean; type: "file" | "folder"; parentId: string | null }>({
    open: false,
    type: "file",
    parentId: null,
  });
  const [newItemName, setNewItemName] = useState("");
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [isRootDragOver, setIsRootDragOver] = useState(false);

  const toggleFolder = useCallback((nodeId: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addNodeToTree = (
    nodes: FileNode[],
    parentId: string | null,
    newNode: FileNode
  ): FileNode[] => {
    if (parentId === null) {
      return [...nodes, newNode];
    }

    return nodes.map((node) => {
      if (node.id === parentId) {
        return {
          ...node,
          children: [...(node.children || []), newNode],
        };
      }
      if (node.children) {
        return {
          ...node,
          children: addNodeToTree(node.children, parentId, newNode),
        };
      }
      return node;
    });
  };

  const updateNodeInTree = (
    nodes: FileNode[],
    nodeId: string,
    updates: Partial<FileNode>
  ): FileNode[] => {
    return nodes.map((node) => {
      if (node.id === nodeId) {
        return { ...node, ...updates };
      }
      if (node.children) {
        return {
          ...node,
          children: updateNodeInTree(node.children, nodeId, updates),
        };
      }
      return node;
    });
  };

  const deleteNodeFromTree = (nodes: FileNode[], nodeId: string): FileNode[] => {
    return nodes
      .filter((node) => node.id !== nodeId)
      .map((node) => {
        if (node.children) {
          return {
            ...node,
            children: deleteNodeFromTree(node.children, nodeId),
          };
        }
        return node;
      });
  };

  // Find a node by ID in the tree
  const findNodeById = (nodes: FileNode[], nodeId: string): FileNode | null => {
    for (const node of nodes) {
      if (node.id === nodeId) return node;
      if (node.children) {
        const found = findNodeById(node.children, nodeId);
        if (found) return found;
      }
    }
    return null;
  };

  // Check if targetId is a descendant of nodeId (to prevent circular moves)
  const isDescendant = (nodes: FileNode[], nodeId: string, targetId: string): boolean => {
    const node = findNodeById(nodes, nodeId);
    if (!node || !node.children) return false;
    
    for (const child of node.children) {
      if (child.id === targetId) return true;
      if (child.type === "folder" && isDescendant([child], child.id, targetId)) return true;
    }
    return false;
  };

  // Move a node to a new parent folder
  const handleMoveNode = useCallback((nodeId: string, targetFolderId: string | null) => {
    // Don't move to itself
    if (nodeId === targetFolderId) return;
    
    // Don't move a folder into its own descendant
    if (targetFolderId && isDescendant(files, nodeId, targetFolderId)) {
      toast.error("Cannot move a folder into its own subfolder");
      return;
    }

    const nodeToMove = findNodeById(files, nodeId);
    if (!nodeToMove) return;

    // Remove from current location
    let updatedFiles = deleteNodeFromTree(files, nodeId);

    // Add to new location
    if (targetFolderId === null) {
      // Move to root
      updatedFiles = [...updatedFiles, { ...nodeToMove, parentId: undefined }];
    } else {
      // Move to target folder
      updatedFiles = addNodeToTree(updatedFiles, targetFolderId, { ...nodeToMove, parentId: targetFolderId });
      // Expand the target folder
      setExpandedFolders(prev => new Set([...prev, targetFolderId]));
    }

    onFilesChange(updatedFiles);
    toast.success(`Moved "${nodeToMove.name}" successfully`);
  }, [files, onFilesChange]);

  const handleCreateFile = (parentId: string | null) => {
    setCreateDialog({ open: true, type: "file", parentId });
    setNewItemName("");
    if (parentId) {
      setExpandedFolders((prev) => new Set([...prev, parentId]));
    }
  };

  const handleCreateFolder = (parentId: string | null) => {
    setCreateDialog({ open: true, type: "folder", parentId });
    setNewItemName("");
    if (parentId) {
      setExpandedFolders((prev) => new Set([...prev, parentId]));
    }
  };

  const getDefaultContent = (fileName: string): string => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    const baseName = fileName.replace(/\.[^/.]+$/, '');
    const componentName = baseName.charAt(0).toUpperCase() + baseName.slice(1);
    
    switch (ext) {
      case 'tsx':
      case 'jsx':
        return `import React from 'react';

export default function ${componentName}() {
  return (
    <div>
      <h1>${componentName}</h1>
    </div>
  );
}`;
      case 'ts':
      case 'js':
        return `// ${fileName}\n\nexport {};\n`;
      case 'css':
        return `/* ${fileName} */\n\n`;
      case 'html':
        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${baseName}</title>
</head>
<body>
  
</body>
</html>`;
      case 'json':
        return `{\n  \n}\n`;
      default:
        return '';
    }
  };

  const handleCreateSubmit = () => {
    if (!newItemName.trim()) {
      toast.error("Please enter a name");
      return;
    }

    const fileName = newItemName.trim();
    const newNode: FileNode = {
      id: generateId(),
      name: fileName,
      type: createDialog.type,
      content: createDialog.type === "file" ? getDefaultContent(fileName) : undefined,
      children: createDialog.type === "folder" ? [] : undefined,
      parentId: createDialog.parentId || undefined,
    };

    const updatedFiles = addNodeToTree(files, createDialog.parentId, newNode);
    onFilesChange(updatedFiles);
    setCreateDialog({ open: false, type: "file", parentId: null });
    toast.success(`${createDialog.type === "file" ? "File" : "Folder"} created!`);

    if (createDialog.type === "file") {
      onFileSelect(newNode);
    }
  };

  const handleRename = (nodeId: string, newName: string) => {
    const updatedFiles = updateNodeInTree(files, nodeId, { name: newName });
    onFilesChange(updatedFiles);
    toast.success("Renamed successfully!");
  };

  const handleDelete = (nodeId: string) => {
    const updatedFiles = deleteNodeFromTree(files, nodeId);
    onFilesChange(updatedFiles);
    toast.success("Deleted successfully!");
  };

  return (
    <div className="h-full flex flex-col bg-card/30">
      {/* Explorer Header */}
      <div className="h-10 flex items-center justify-between px-3 border-b border-border">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Files</span>
        <TooltipProvider delayDuration={300}>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <button 
                  className="p-1.5 hover:bg-secondary rounded-md text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => handleCreateFile(null)}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">New File</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button 
                  className="p-1.5 hover:bg-secondary rounded-md text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => handleCreateFolder(null)}
                >
                  <FolderPlus className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">New Folder</TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </div>

      {/* Project Section */}
      <div className="flex-1 overflow-hidden">
        {/* Project Header */}
        <div 
          className="h-8 flex items-center px-3 text-xs font-medium cursor-pointer hover:bg-secondary/50 select-none text-foreground"
          onClick={() => setIsExplorerExpanded(!isExplorerExpanded)}
        >
          {isExplorerExpanded ? (
            <ChevronDown className="w-4 h-4 mr-1 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 mr-1 text-muted-foreground" />
          )}
          <span className="truncate flex-1">{projectName}</span>
        </div>

        {/* File Tree */}
        {isExplorerExpanded && (
          <ScrollArea className="flex-1 h-[calc(100%-22px)]">
            <div 
              className={cn(
                "pb-4 min-h-full",
                isRootDragOver && "bg-primary/10"
              )}
              onDragOver={(e) => {
                e.preventDefault();
                if (draggingNodeId) {
                  setIsRootDragOver(true);
                }
              }}
              onDragLeave={() => setIsRootDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsRootDragOver(false);
                const draggedNodeId = e.dataTransfer.getData("text/plain");
                if (draggedNodeId) {
                  handleMoveNode(draggedNodeId, null);
                }
              }}
            >
              {files
                .sort((a, b) => {
                  if (a.type === b.type) return a.name.localeCompare(b.name);
                  return a.type === "folder" ? -1 : 1;
                })
                .map((node) => (
                  <VSCodeFileTreeItem
                    key={node.id}
                    node={node}
                    depth={0}
                    activeFileId={activeFileId}
                    expandedFolders={expandedFolders}
                    onFileClick={onFileSelect}
                    onToggleFolder={toggleFolder}
                    onCreateFile={handleCreateFile}
                    onCreateFolder={handleCreateFolder}
                    onRename={handleRename}
                    onDelete={handleDelete}
                    onMoveNode={handleMoveNode}
                    onDragStart={(nodeId) => setDraggingNodeId(nodeId)}
                    onDragEnd={() => setDraggingNodeId(null)}
                    draggingNodeId={draggingNodeId}
                  />
                ))}
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={createDialog.open} onOpenChange={(open) => setCreateDialog((prev) => ({ ...prev, open }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Create New {createDialog.type === "file" ? "File" : "Folder"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <Input
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder={createDialog.type === "file" ? "filename.tsx" : "folder-name"}
              onKeyDown={(e) => e.key === "Enter" && handleCreateSubmit()}
              autoFocus
            />
            <Button onClick={handleCreateSubmit} className="w-full">
              Create {createDialog.type === "file" ? "File" : "Folder"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
