import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FolderOpen, Code, HardDrive, Zap } from "lucide-react";
import { useUsageLimits } from "@/hooks/useUsageLimits";
import { useNavigate } from "react-router-dom";

interface UsageItemProps {
  icon: React.ReactNode;
  label: string;
  current: number;
  max: number;
  unit?: string;
}

const UsageItem = ({ icon, label, current, max, unit = "" }: UsageItemProps) => {
  const isUnlimited = max === -1;
  const percentage = isUnlimited ? 0 : Math.min((current / max) * 100, 100);
  const isNearLimit = !isUnlimited && percentage >= 80;
  const isAtLimit = !isUnlimited && percentage >= 100;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          {icon}
          <span className="text-muted-foreground">{label}</span>
        </div>
        <span className={`text-sm font-medium ${isAtLimit ? 'text-destructive' : isNearLimit ? 'text-orange-500' : ''}`}>
          {current}{unit} / {isUnlimited ? '∞' : `${max}${unit}`}
        </span>
      </div>
      {!isUnlimited && (
        <Progress 
          value={percentage} 
          className={`h-2 ${isAtLimit ? '[&>div]:bg-destructive' : isNearLimit ? '[&>div]:bg-orange-500' : ''}`}
        />
      )}
      {isUnlimited && (
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div className="h-full w-full bg-gradient-to-r from-primary/30 to-primary/10" />
        </div>
      )}
    </div>
  );
};

export const UsageMeter = () => {
  const { limits, usage, isLoading } = useUsageLimits();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded" />
            <div className="h-8 bg-muted rounded" />
            <div className="h-8 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const showUpgrade = limits.planName === "Free" || limits.planName === "Pro";

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Usage</CardTitle>
          <Badge variant="outline" className="text-xs">
            {limits.planName} Plan
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <UsageItem
          icon={<FolderOpen className="w-4 h-4 text-muted-foreground" />}
          label="Projects"
          current={usage.projectsCount}
          max={limits.maxProjects}
        />
        <UsageItem
          icon={<Code className="w-4 h-4 text-muted-foreground" />}
          label="Components"
          current={usage.componentsCount}
          max={limits.maxComponents}
        />
        <UsageItem
          icon={<HardDrive className="w-4 h-4 text-muted-foreground" />}
          label="Storage"
          current={usage.storageUsedMb}
          max={limits.maxStorageMb}
          unit=" MB"
        />

        {showUpgrade && (
          <Button 
            variant="outline" 
            className="w-full mt-4 gap-2"
            onClick={() => navigate("/pricing")}
          >
            <Zap className="w-4 h-4" />
            Upgrade Plan
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
