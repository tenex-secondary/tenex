import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Download, Share2, MoreVertical, Loader2, Settings, Trash2 } from "lucide-react";
import { ShareProjectDialog } from "./ShareProjectDialog";
import { useProjectDownload } from "@/hooks/useProjectDownload";
import { FileNode } from "@/components/ide/FileTreeItem";

interface PageType {
  id: string;
  name: string;
  content: string;
}

interface ProjectActionsProps {
  projectId: string;
  projectName: string;
  files: FileNode[];
  pages: PageType[];
}

export function ProjectActions({ projectId, projectName, files, pages }: ProjectActionsProps) {
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const { downloadProject, isDownloading } = useProjectDownload();

  const handleDownload = () => {
    downloadProject(projectName, files, pages);
  };

  return (
    <>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="h-8"
          onClick={handleDownload}
          disabled={isDownloading}
        >
          {isDownloading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span className="ml-1 hidden sm:inline">Download</span>
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          className="h-8"
          onClick={() => setShareDialogOpen(true)}
        >
          <Share2 className="w-4 h-4" />
          <span className="ml-1 hidden sm:inline">Share</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setShareDialogOpen(true)}>
              <Share2 className="w-4 h-4 mr-2" />
              Share Project
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleDownload} disabled={isDownloading}>
              <Download className="w-4 h-4 mr-2" />
              Download as ZIP
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <Settings className="w-4 h-4 mr-2" />
              Project Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive">
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Project
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ShareProjectDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        projectId={projectId}
        projectName={projectName}
      />
    </>
  );
}
