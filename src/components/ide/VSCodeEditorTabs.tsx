import { X, FileCode2, FileJson, FileType, FileText, FileCog } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

export interface OpenTab {
  id: string;
  name: string;
  type: "file" | "page";
  isDirty?: boolean;
}

interface VSCodeEditorTabsProps {
  tabs: OpenTab[];
  activeTabId?: string;
  onTabClick: (tab: OpenTab) => void;
  onTabClose: (tabId: string) => void;
}

// Get file icon based on extension
const getFileIcon = (filename: string) => {
  const ext = filename.split('.').pop()?.toLowerCase();
  const name = filename.toLowerCase();
  
  if (name === 'package.json') return <FileJson className="w-4 h-4 text-green-400" />;
  if (name === 'tsconfig.json') return <FileCog className="w-4 h-4 text-blue-400" />;
  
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
      return <FileType className="w-4 h-4 text-pink-400" />;
    case 'html':
      return <FileCode2 className="w-4 h-4 text-orange-400" />;
    case 'md':
      return <FileText className="w-4 h-4 text-blue-300" />;
    default:
      return <FileText className="w-4 h-4 text-gray-400" />;
  }
};

export const VSCodeEditorTabs = ({ tabs, activeTabId, onTabClick, onTabClose }: VSCodeEditorTabsProps) => {
  if (tabs.length === 0) {
    return (
      <div className="h-10 bg-card/30 border-b border-border flex items-center px-4">
        <span className="text-xs text-muted-foreground">No files open</span>
      </div>
    );
  }

  return (
    <div className="h-10 bg-card/30 border-b border-border">
      <ScrollArea className="w-full">
        <div className="flex items-center h-10 gap-0.5 px-1">
          {tabs.map((tab) => {
            const isActive = activeTabId === tab.id;
            
            return (
              <div
                key={tab.id}
                className={cn(
                  "group flex items-center gap-2 px-3 h-8 cursor-pointer transition-all rounded-md min-w-[100px] max-w-[180px]",
                  isActive
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                )}
                onClick={() => onTabClick(tab)}
              >
                {/* File icon */}
                {getFileIcon(tab.name)}
                
                {/* Tab name */}
                <span className="text-sm truncate flex-1">
                  {tab.name}
                </span>
                
                {/* Dirty indicator or close button */}
                <div className="w-5 h-5 flex items-center justify-center shrink-0">
                  {tab.isDirty ? (
                    <div className="w-2 h-2 rounded-full bg-primary" />
                  ) : (
                    <button
                      className={cn(
                        "w-5 h-5 rounded flex items-center justify-center transition-opacity hover:bg-secondary",
                        isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        onTabClose(tab.id);
                      }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" className="h-1" />
      </ScrollArea>
    </div>
  );
};
