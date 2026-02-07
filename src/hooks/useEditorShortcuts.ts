import { useEffect, useCallback, useRef } from "react";

interface EditorShortcutsConfig {
  onSave: () => void;
  onCloseTab: () => void;
  onNextTab: () => void;
  onPrevTab: () => void;
  onQuickOpen: () => void;
  onGoToLine: () => void;
  onTogglePreview: () => void;
  onToggleSidebar: () => void;
  onToggleTerminal: () => void;
  onToggleAI?: () => void;
  onToggleVibeCoding?: () => void;
  enabled?: boolean;
}

export const useEditorShortcuts = ({
  onSave,
  onCloseTab,
  onNextTab,
  onPrevTab,
  onQuickOpen,
  onGoToLine,
  onTogglePreview,
  onToggleSidebar,
  onToggleTerminal,
  onToggleAI,
  onToggleVibeCoding,
  enabled = true,
}: EditorShortcutsConfig) => {
  const handlersRef = useRef({
    onSave,
    onCloseTab,
    onNextTab,
    onPrevTab,
    onQuickOpen,
    onGoToLine,
    onTogglePreview,
    onToggleSidebar,
    onToggleTerminal,
    onToggleAI,
    onToggleVibeCoding,
  });

  // Update refs to avoid stale closures
  useEffect(() => {
    handlersRef.current = {
      onSave,
      onCloseTab,
      onNextTab,
      onPrevTab,
      onQuickOpen,
      onGoToLine,
      onTogglePreview,
      onToggleSidebar,
      onToggleTerminal,
      onToggleAI,
      onToggleVibeCoding,
    };
  }, [onSave, onCloseTab, onNextTab, onPrevTab, onQuickOpen, onGoToLine, onTogglePreview, onToggleSidebar, onToggleTerminal, onToggleAI, onToggleVibeCoding]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
      const ctrlOrCmd = isMac ? event.metaKey : event.ctrlKey;

      // Ctrl/Cmd + S: Save
      if (ctrlOrCmd && event.key.toLowerCase() === "s") {
        event.preventDefault();
        handlersRef.current.onSave();
        return;
      }

      // Ctrl/Cmd + W: Close current tab
      if (ctrlOrCmd && event.key.toLowerCase() === "w") {
        event.preventDefault();
        handlersRef.current.onCloseTab();
        return;
      }

      // Ctrl/Cmd + P: Quick file open
      if (ctrlOrCmd && event.key.toLowerCase() === "p" && !event.shiftKey) {
        event.preventDefault();
        handlersRef.current.onQuickOpen();
        return;
      }

      // Ctrl/Cmd + G: Go to line
      if (ctrlOrCmd && event.key.toLowerCase() === "g") {
        event.preventDefault();
        handlersRef.current.onGoToLine();
        return;
      }

      // Ctrl/Cmd + Tab: Next tab
      if (ctrlOrCmd && event.key === "Tab" && !event.shiftKey) {
        event.preventDefault();
        handlersRef.current.onNextTab();
        return;
      }

      // Ctrl/Cmd + Shift + Tab: Previous tab
      if (ctrlOrCmd && event.key === "Tab" && event.shiftKey) {
        event.preventDefault();
        handlersRef.current.onPrevTab();
        return;
      }

      // Ctrl/Cmd + \: Toggle preview
      if (ctrlOrCmd && event.key === "\\") {
        event.preventDefault();
        handlersRef.current.onTogglePreview();
        return;
      }

      // Ctrl/Cmd + B: Toggle sidebar
      if (ctrlOrCmd && event.key.toLowerCase() === "b") {
        event.preventDefault();
        handlersRef.current.onToggleSidebar();
        return;
      }

      // Ctrl/Cmd + `: Toggle terminal
      if (ctrlOrCmd && event.key === "`") {
        event.preventDefault();
        handlersRef.current.onToggleTerminal();
        return;
      }

      // Ctrl/Cmd + I: Toggle AI assistant
      if (ctrlOrCmd && event.key.toLowerCase() === "i" && !event.shiftKey) {
        event.preventDefault();
        handlersRef.current.onToggleAI?.();
        return;
      }

      // Ctrl/Cmd + Shift + V: Toggle Vibe Coding
      if (ctrlOrCmd && event.shiftKey && event.key.toLowerCase() === "v") {
        event.preventDefault();
        handlersRef.current.onToggleVibeCoding?.();
        return;
      }
    },
    [enabled]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
};

export const getShortcutKey = (key: string, withShift = false): string => {
  const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
  const modifier = isMac ? "⌘" : "Ctrl+";
  const shift = withShift ? (isMac ? "⇧" : "Shift+") : "";
  return `${modifier}${shift}${key.toUpperCase()}`;
};
