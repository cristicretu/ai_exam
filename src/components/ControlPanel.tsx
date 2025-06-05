import { Settings2, HelpCircle } from "lucide-react";

interface ControlPanelProps {
  onSettingsClick: () => void;
  onHelpClick: () => void;
}

export function ControlPanel({
  onSettingsClick,
  onHelpClick,
}: ControlPanelProps) {
  return (
    <>
      {/* Keyboard shortcut hint */}
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 text-[13px] text-[var(--ios-text-secondary)]">
        Press {navigator.platform.includes("Mac") ? "⌘" : "Ctrl"} + K to search
        questions
      </div>

      {/* Settings and Help Panel */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex gap-4">
        <button
          onClick={onSettingsClick}
          className="p-3 rounded-full bg-[var(--ios-card-background)] border border-[var(--ios-border)] text-[var(--ios-text-secondary)] hover:text-[var(--ios-text)] transition-colors"
        >
          <Settings2 size={20} />
        </button>

        <button
          onClick={onHelpClick}
          className="p-3 rounded-full bg-[var(--ios-card-background)] border border-[var(--ios-border)] text-[var(--ios-text-secondary)] hover:text-[var(--ios-text)] transition-colors"
        >
          <HelpCircle size={20} />
        </button>
      </div>
    </>
  );
}
