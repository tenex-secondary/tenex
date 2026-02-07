import { useState, useCallback } from "react";
import { Plus, FolderPlus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileTreeItem, FileNode } from "./FileTreeItem";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

interface FileTreeProps {
  files: FileNode[];
  activeFileId?: string;
  onFileSelect: (node: FileNode) => void;
  onFilesChange: (files: FileNode[]) => void;
}

export const FileTree = ({ files, activeFileId, onFileSelect, onFilesChange }: FileTreeProps) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(["1"]));
  const [searchQuery, setSearchQuery] = useState("");
  const [createDialog, setCreateDialog] = useState<{ open: boolean; type: "file" | "folder"; parentId: string | null }>({
    open: false,
    type: "file",
    parentId: null,
  });
  const [newItemName, setNewItemName] = useState("");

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

  const handleCreateSubmit = () => {
    if (!newItemName.trim()) {
      toast.error("Please enter a name");
      return;
    }

    const newNode: FileNode = {
      id: generateId(),
      name: newItemName.trim(),
      type: createDialog.type,
      content: createDialog.type === "file" ? "" : undefined,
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

  const filterFiles = (nodes: FileNode[], query: string): FileNode[] => {
    if (!query.trim()) return nodes;

    return nodes.reduce<FileNode[]>((acc, node) => {
      if (node.name.toLowerCase().includes(query.toLowerCase())) {
        acc.push(node);
      } else if (node.children) {
        const filteredChildren = filterFiles(node.children, query);
        if (filteredChildren.length > 0) {
          acc.push({ ...node, children: filteredChildren });
        }
      }
      return acc;
    }, []);
  };

  const filteredFiles = filterFiles(files, searchQuery);

  return (
    <div className="flex flex-col h-full">
      {/* Search & Actions */}
      <div className="p-2 space-y-2 border-b border-border">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files..."
            className="h-7 pl-7 text-xs bg-secondary/50"
          />
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="flex-1 h-7 text-xs"
            onClick={() => handleCreateFile(null)}
          >
            <Plus className="w-3 h-3 mr-1" />
            File
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="flex-1 h-7 text-xs"
            onClick={() => handleCreateFolder(null)}
          >
            <FolderPlus className="w-3 h-3 mr-1" />
            Folder
          </Button>
        </div>
      </div>

      {/* File Tree */}
      <ScrollArea className="flex-1">
        <div className="p-1">
          {filteredFiles.map((node) => (
            <FileTreeItem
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
            />
          ))}
        </div>
      </ScrollArea>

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
