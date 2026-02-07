/**
 * Mode Controller
 * 
 * Manages transitions between edit, preview, and live modes.
 * 
 * Why a separate controller?
 * - Mode transitions have complex rules (clearing state, restoring state)
 * - Decouples mode logic from chat logic
 * - Makes testing mode behavior easier
 * - Single source of truth for "what happens when mode changes"
 */

import {
  ChatMode,
  ModeConfig,
  ChatMessage,
  ChatState,
  ChatAction,
} from './types';
import { createDefaultConfig } from './chatState';

// ============================================================================
// MODE TRANSITION RULES
// ============================================================================

/**
 * Defines what happens during each mode transition
 * Why explicit rules:
 * - Documents expected behavior
 * - Prevents bugs from implicit assumptions
 * - Easy to audit and test
 */
interface ModeTransition {
  from: ChatMode;
  to: ChatMode;
  clearMessages: boolean;
  preserveMessagesOnExit?: boolean;
}

const MODE_TRANSITIONS: ModeTransition[] = [
  // edit -> preview: Clear messages, start fresh
  { from: 'edit', to: 'preview', clearMessages: true },
  
  // edit -> live: Keep any existing messages (shouldn't be any)
  { from: 'edit', to: 'live', clearMessages: false },
  
  // preview -> edit: Clear preview messages, restore nothing
  { from: 'preview', to: 'edit', clearMessages: true },
  
  // preview -> live: Clear preview messages (preview is ephemeral)
  { from: 'preview', to: 'live', clearMessages: true },
  
  // live -> edit: Clear messages (going back to building)
  { from: 'live', to: 'edit', clearMessages: true },
  
  // live -> preview: Preserve live messages for potential restoration
  { from: 'live', to: 'preview', clearMessages: true, preserveMessagesOnExit: true },
];

/**
 * Get transition rules for a mode change
 */
export const getTransitionRules = (
  from: ChatMode,
  to: ChatMode
): ModeTransition | null => {
  return MODE_TRANSITIONS.find(t => t.from === from && t.to === to) ?? null;
};

// ============================================================================
// MODE CONTROLLER CLASS
// ============================================================================

export class ModeController {
  private currentMode: ChatMode;
  private config: ModeConfig;
  private savedMessages: ChatMessage[] | null = null;
  private onStateChange: (action: ChatAction) => void;

  constructor(
    initialMode: ChatMode,
    onStateChange: (action: ChatAction) => void
  ) {
    this.currentMode = initialMode;
    this.config = createDefaultConfig(initialMode);
    this.onStateChange = onStateChange;
  }

  /**
   * Get current mode
   */
  getMode(): ChatMode {
    return this.currentMode;
  }

  /**
   * Get current config
   */
  getConfig(): ModeConfig {
    return { ...this.config };
  }

  /**
   * Enter preview mode
   * 
   * Why separate enterPreview:
   * - Preview has unique behavior (system prompt injection, mock toggle)
   * - Clear entry point for UI to call
   * - Encapsulates all preview-specific logic
   */
  enterPreview(
    systemPromptOverride?: string,
    useMockResponses: boolean = true,
    currentMessages?: ChatMessage[]
  ): void {
    if (this.currentMode === 'preview') {
      // Already in preview, just update config
      this.config = {
        ...this.config,
        systemPromptOverride,
        useMockResponses,
      };
      return;
    }

    const transition = getTransitionRules(this.currentMode, 'preview');
    
    // Save current messages if transitioning from live
    if (transition?.preserveMessagesOnExit && currentMessages) {
      this.savedMessages = [...currentMessages];
    }

    this.currentMode = 'preview';
    this.config = {
      mode: 'preview',
      useMockResponses,
      persistMessages: false,
      systemPromptOverride,
    };

    this.onStateChange({
      type: 'SWITCH_MODE',
      payload: {
        mode: 'preview',
        config: this.config,
      },
    });
  }

  /**
   * Exit preview mode
   * 
   * Why explicit exit:
   * - Need to determine destination mode
   * - May need to restore saved messages
   * - Clear cleanup point
   */
  exitPreview(returnToMode: ChatMode = 'edit'): void {
    if (this.currentMode !== 'preview') {
      return;
    }

    this.currentMode = returnToMode;
    this.config = createDefaultConfig(returnToMode);

    this.onStateChange({
      type: 'SWITCH_MODE',
      payload: {
        mode: returnToMode,
        config: this.config,
      },
    });

    // Restore saved messages if returning to live
    if (returnToMode === 'live' && this.savedMessages) {
      this.onStateChange({
        type: 'RESTORE_MESSAGES',
        payload: this.savedMessages,
      });
      this.savedMessages = null;
    }
  }

  /**
   * Enter live mode
   */
  enterLive(): void {
    if (this.currentMode === 'live') {
      return;
    }

    this.currentMode = 'live';
    this.config = {
      mode: 'live',
      useMockResponses: false,
      persistMessages: true,
    };

    this.onStateChange({
      type: 'SWITCH_MODE',
      payload: {
        mode: 'live',
        config: this.config,
      },
    });
  }

  /**
   * Return to edit mode
   */
  enterEdit(): void {
    if (this.currentMode === 'edit') {
      return;
    }

    this.currentMode = 'edit';
    this.config = createDefaultConfig('edit');
    this.savedMessages = null;

    this.onStateChange({
      type: 'SWITCH_MODE',
      payload: {
        mode: 'edit',
        config: this.config,
      },
    });
  }

  /**
   * Toggle mock responses in preview
   * 
   * Why toggleable:
   * - Developer might want to test with real AI
   * - Quick switch between mock/real during development
   * - Saves API costs by defaulting to mock
   */
  toggleMockResponses(): void {
    if (this.currentMode !== 'preview') {
      return; // Only applicable in preview
    }

    this.config = {
      ...this.config,
      useMockResponses: !this.config.useMockResponses,
    };

    // Notify of config change without clearing messages
    this.onStateChange({
      type: 'SWITCH_MODE',
      payload: {
        mode: 'preview',
        config: this.config,
      },
    });
  }

  /**
   * Update system prompt override
   */
  setSystemPromptOverride(prompt: string | undefined): void {
    this.config = {
      ...this.config,
      systemPromptOverride: prompt,
    };
  }

  /**
   * Check if current mode allows sending messages
   */
  canSendMessages(): boolean {
    // Edit mode is for building, not chatting
    return this.currentMode !== 'edit';
  }

  /**
   * Check if messages should be persisted
   */
  shouldPersistMessages(): boolean {
    return this.config.persistMessages;
  }

  /**
   * Get effective system prompt
   */
  getEffectiveSystemPrompt(defaultPrompt: string): string {
    if (this.currentMode === 'preview' && this.config.systemPromptOverride) {
      return this.config.systemPromptOverride;
    }
    return defaultPrompt;
  }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/**
 * Create a mode controller instance
 * Why factory:
 * - Encapsulates initialization logic
 * - Easy to mock in tests
 * - Single creation pattern
 */
export const createModeController = (
  initialMode: ChatMode,
  onStateChange: (action: ChatAction) => void
): ModeController => {
  return new ModeController(initialMode, onStateChange);
};
