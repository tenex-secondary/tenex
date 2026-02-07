import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Zap, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface UpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message: string;
  resourceType: 'project' | 'component' | 'storage';
}

const upgradeFeatures = {
  project: [
    "Up to 25 projects on Pro",
    "Unlimited projects on Team",
    "Priority support",
    "Advanced analytics",
  ],
  component: [
    "Up to 100 components on Pro",
    "Unlimited components on Team",
    "Component sharing",
    "Version history",
  ],
  storage: [
    "5GB storage on Pro",
    "50GB storage on Team",
    "CDN delivery",
    "Asset optimization",
  ],
};

export const UpgradeDialog = ({ 
  open, 
  onOpenChange, 
  message, 
  resourceType 
}: UpgradeDialogProps) => {
  const navigate = useNavigate();

  const handleUpgrade = () => {
    onOpenChange(false);
    navigate("/pricing");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-zinc-400" />
            Upgrade Required
          </DialogTitle>
          <DialogDescription className="pt-2">
            {message}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <p className="text-sm font-medium mb-3">Upgrade to unlock:</p>
          <ul className="space-y-2">
            {upgradeFeatures[resourceType].map((feature) => (
              <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                <Check className="w-4 h-4 text-zinc-400" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <DialogFooter className="flex gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Maybe Later
          </Button>
          <Button onClick={handleUpgrade} className="gap-2">
            <Zap className="w-4 h-4" />
            View Plans
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
