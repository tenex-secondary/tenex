import { useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface ShortcutConfig {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  action: () => void;
  description: string;
}

export const useKeyboardShortcuts = (additionalShortcuts: ShortcutConfig[] = []) => {
  const navigate = useNavigate();

  const defaultShortcuts: ShortcutConfig[] = [
    {
      key: "n",
      ctrl: true,
      action: () => navigate("/projects"),
      description: "New Project",
    },
    {
      key: "d",
      ctrl: true,
      action: () => navigate("/dashboard"),
      description: "Go to Dashboard",
    },
    {
      key: "c",
      ctrl: true,
      shift: true,
      action: () => navigate("/components"),
      description: "Components Library",
    },
    {
      key: ",",
      ctrl: true,
      action: () => navigate("/settings"),
      description: "Settings",
    },
    {
      key: "k",
      ctrl: true,
      action: () => {
        // This will be handled by the command palette
        const event = new CustomEvent("open-command-palette");
        window.dispatchEvent(event);
      },
      description: "Open Command Palette",
    },
  ];

  const shortcuts = [...defaultShortcuts, ...additionalShortcuts];

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      for (const shortcut of shortcuts) {
        const ctrlOrMeta = shortcut.ctrl
          ? event.ctrlKey || event.metaKey
          : true;
        const shiftKey = shortcut.shift ? event.shiftKey : !event.shiftKey;

        if (
          event.key.toLowerCase() === shortcut.key.toLowerCase() &&
          ctrlOrMeta &&
          shiftKey
        ) {
          event.preventDefault();
          shortcut.action();
          return;
        }
      }
    },
    [shortcuts]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return shortcuts;
};

export const getShortcutDisplay = (shortcut: ShortcutConfig): string => {
  const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
  const parts: string[] = [];

  if (shortcut.ctrl) {
    parts.push(isMac ? "⌘" : "Ctrl");
  }
  if (shortcut.shift) {
    parts.push(isMac ? "⇧" : "Shift");
  }
  parts.push(shortcut.key.toUpperCase());

  return parts.join(isMac ? "" : "+");
};
