import { X, File } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

export interface OpenTab {
  id: string;
  name: string;
  type: "file" | "page";
  isDirty?: boolean;
}

interface EditorTabsProps {
  tabs: OpenTab[];
  activeTabId?: string;
  onTabClick: (tab: OpenTab) => void;
  onTabClose: (tabId: string) => void;
}

export const EditorTabs = ({ tabs, activeTabId, onTabClick, onTabClose }: EditorTabsProps) => {
  if (tabs.length === 0) {
    return (
      <div className="h-9 border-b border-border flex items-center px-4 bg-card/30">
        <span className="text-xs text-muted-foreground">No files open</span>
      </div>
    );
  }

  return (
    <div className="h-9 border-b border-border bg-card/30">
      <ScrollArea className="w-full">
        <div className="flex items-center h-9">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={cn(
                "group flex items-center gap-1.5 px-3 h-full border-r border-border cursor-pointer transition-colors",
                activeTabId === tab.id
                  ? "bg-background text-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              )}
              onClick={() => onTabClick(tab)}
            >
              <File className="w-3 h-3 shrink-0" />
              <span className="text-xs whitespace-nowrap">
                {tab.name}
                {tab.isDirty && <span className="text-primary ml-0.5">•</span>}
              </span>
              <button
                className={cn(
                  "p-0.5 rounded hover:bg-secondary transition-opacity",
                  activeTabId === tab.id ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  onTabClose(tab.id);
                }}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
};
