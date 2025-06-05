import * as Dialog from "@radix-ui/react-dialog";

interface HelpDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HelpDialog({ isOpen, onOpenChange }: HelpDialogProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50" />
        <Dialog.Content className="fixed bottom-[100px] left-1/2 -translate-x-1/2 w-[90%] max-w-md p-6 rounded-[18px] bg-[var(--ios-card-background)] border border-[var(--ios-border)] shadow-lg text-[var(--ios-text)]">
          <Dialog.Title className="text-[22px] mb-4">
            Keyboard Shortcuts
          </Dialog.Title>
          <div className="space-y-3">
            <div>
              <h3 className="text-[17px] mb-2">Navigation</h3>
              <ul className="space-y-2 text-[15px] text-[var(--ios-text-secondary)]">
                <li>↑/↓ - Navigate between answers</li>
                <li>Tab/Shift+Tab - Cycle through answers</li>
                <li>Enter - Submit answer or go to next question</li>
                <li>Space - Select/deselect focused answer</li>
                <li>
                  {navigator.platform.includes("Mac") ? "⌘" : "Ctrl"} + K -
                  Search questions
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-[17px] mb-2">Quick Selection</h3>
              <p className="text-[15px] text-[var(--ios-text-secondary)]">
                Use number keys (1-9) to quickly select answers
              </p>
            </div>
            <div>
              <h3 className="text-[17px] mb-2">Multiple Choice Questions</h3>
              <p className="text-[15px] text-[var(--ios-text-secondary)]">
                Some questions allow multiple answers. Select all that apply
                before submitting.
              </p>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
