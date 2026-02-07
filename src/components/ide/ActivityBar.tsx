import { cn } from "@/lib/utils";
import { 
  Files, 
  Search, 
  Layers,
  Settings,
  Terminal,
  Bot,
  Wand2,
  Cloud
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useNavigate } from "react-router-dom";

export type ActivityView = "explorer" | "search" | "components" | "ai" | "vibe" | "deploy";

interface ActivityBarProps {
  activeView: ActivityView;
  onViewChange: (view: ActivityView) => void;
  showTerminal?: boolean;
  onToggleTerminal?: () => void;
  onSettingsClick?: () => void;
  className?: string;
}

interface ActivityItem {
  id: ActivityView;
  icon: React.ElementType;
  label: string;
  gradient?: boolean;
}

const activities: ActivityItem[] = [
  { id: "explorer", icon: Files, label: "Files" },
  { id: "search", icon: Search, label: "Search" },
  { id: "components", icon: Layers, label: "Components" },
  { id: "ai", icon: Bot, label: "AI Assistant (Ctrl+I)" },
  { id: "vibe", icon: Wand2, label: "Vibe Coding ✨ (Ctrl+Shift+V)", gradient: true },
  { id: "deploy", icon: Cloud, label: "Cloud Deployment (Ctrl+Shift+D)" },
];

export const ActivityBar = ({ activeView, onViewChange, showTerminal, onToggleTerminal, onSettingsClick, className }: ActivityBarProps) => {
  const navigate = useNavigate();
  
  const handleSettingsClick = () => {
    if (onSettingsClick) {
      onSettingsClick();
    } else {
      navigate("/settings");
    }
  };

  return (
    <TooltipProvider delayDuration={300}>
      <div 
        className={cn(
          "w-12 bg-card/50 flex flex-col items-center border-r border-border",
          className
        )}
      >
        {/* Top Icons */}
        <div className="flex flex-col items-center pt-2 gap-1">
          {activities.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            
            return (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => onViewChange(item.id)}
                    className={cn(
                      "w-10 h-10 flex items-center justify-center rounded-lg transition-all",
                      item.gradient && !isActive && "text-purple-400 hover:text-purple-300",
                      item.gradient && isActive && "bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-purple-400",
                      !item.gradient && isActive && "bg-primary/10 text-primary",
                      !item.gradient && !isActive && "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {item.label}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        {/* Bottom - Terminal & Settings */}
        <div className="mt-auto pb-2 flex flex-col items-center gap-1">
          {onToggleTerminal && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button 
                  onClick={onToggleTerminal}
                  className={cn(
                    "w-10 h-10 flex items-center justify-center rounded-lg transition-all",
                    showTerminal 
                      ? "bg-primary/10 text-primary" 
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                  )}
                >
                  <Terminal className="w-5 h-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Terminal (Ctrl+`)</TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <button 
                onClick={handleSettingsClick}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all"
              >
                <Settings className="w-5 h-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Settings</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </TooltipProvider>
  );
};
