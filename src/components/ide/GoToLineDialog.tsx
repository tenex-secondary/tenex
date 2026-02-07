import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface GoToLineDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGoToLine: (line: number) => void;
  maxLines?: number;
}

export const GoToLineDialog = ({
  open,
  onOpenChange,
  onGoToLine,
  maxLines = 1,
}: GoToLineDialogProps) => {
  const [lineNumber, setLineNumber] = useState("");

  useEffect(() => {
    if (open) {
      setLineNumber("");
    }
  }, [open]);

  const handleSubmit = () => {
    const line = parseInt(lineNumber, 10);
    if (!isNaN(line) && line >= 1 && line <= maxLines) {
      onGoToLine(line);
      onOpenChange(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xs">
        <DialogHeader>
          <DialogTitle>Go to Line</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="space-y-2">
            <Input
              type="number"
              min={1}
              max={maxLines}
              value={lineNumber}
              onChange={(e) => setLineNumber(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Line number (1-${maxLines})`}
              autoFocus
            />
            <p className="text-xs text-muted-foreground">
              Type a line number between 1 and {maxLines}
            </p>
          </div>
          <Button onClick={handleSubmit} className="w-full">
            Go to Line
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
