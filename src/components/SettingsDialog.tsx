import * as Dialog from "@radix-ui/react-dialog";
import { Session } from "../types";

interface SettingsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  testQuestionCount: number;
  onTestQuestionCountChange: (count: number) => void;
  questionsLength: number;
  sessions: Session[];
  onCreateNewSession: (questionCount: number, isTest: boolean) => void;
  onResumeSession: (session: Session) => void;
  onDeleteSession: (sessionId: string) => void;
  onReloadQuestions: () => Promise<void>;
  questionCourse: "ai" | "romana";
  onSwitchCourse: (course: "ai" | "romana") => Promise<void>;
}

export function SettingsDialog({
  isOpen,
  onOpenChange,
  testQuestionCount,
  onTestQuestionCountChange,
  questionsLength,
  sessions,
  onCreateNewSession,
  onResumeSession,
  onDeleteSession,
  onReloadQuestions,
  questionCourse,
  onSwitchCourse,
}: SettingsDialogProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50" />
        <Dialog.Content className="fixed bottom-[100px] left-1/2 -translate-x-1/2 w-[90%] max-w-md p-6 rounded-[18px] bg-[var(--ios-card-background)] border border-[var(--ios-border)] shadow-lg text-[var(--ios-text)]">
          <Dialog.Title className="text-[22px] mb-4">Settings</Dialog.Title>

          <div className="space-y-4">
            <div>
              <label className="text-[15px] text-[var(--ios-text-secondary)]">
                Question Course
              </label>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => onSwitchCourse("ai")}
                  className={`flex-1 py-2 px-4 rounded-[10px] text-[14px] transition-colors ${
                    questionCourse === "ai"
                      ? "bg-[var(--ios-blue)] text-white"
                      : "bg-[var(--ios-background)] border border-[var(--ios-border)] text-[var(--ios-text)]"
                  }`}
                >
                  AI English Course
                </button>
                <button
                  onClick={() => onSwitchCourse("romana")}
                  className={`flex-1 py-2 px-4 rounded-[10px] text-[14px] transition-colors ${
                    questionCourse === "romana"
                      ? "bg-[var(--ios-blue)] text-white"
                      : "bg-[var(--ios-background)] border border-[var(--ios-border)] text-[var(--ios-text)]"
                  }`}
                >
                  AI Romanian Course
                </button>
              </div>
              <p className="text-[12px] text-[var(--ios-text-secondary)] mt-2">
                Current:{" "}
                {questionCourse === "ai"
                  ? "AI English Course"
                  : "AI Romanian Course"}{" "}
                ({questionsLength} questions)
              </p>
            </div>

            <div>
              <label className="text-[15px] text-[var(--ios-text-secondary)]">
                Test Question Count (randomly chosen)
              </label>
              <input
                type="number"
                value={testQuestionCount}
                onChange={(e) => {
                  const value = Math.max(
                    1,
                    Math.min(questionsLength, Number(e.target.value))
                  );
                  onTestQuestionCountChange(value);
                }}
                className="w-full mt-1 px-4 py-2 rounded-[10px] bg-[var(--ios-background)] border border-[var(--ios-border)] text-[var(--ios-text)]"
                min="1"
                max={questionsLength}
                placeholder="Enter number of questions"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  onCreateNewSession(testQuestionCount, true);
                  onOpenChange(false);
                }}
                className="flex-1 py-2 rounded-[14px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
              >
                Start Test
              </button>
              <button
                onClick={() => {
                  onCreateNewSession(questionsLength, false);
                  onOpenChange(false);
                }}
                className="flex-1 py-2 rounded-[14px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
              >
                Practice All
              </button>
            </div>

            <div className="border-t border-[var(--ios-border)] pt-4">
              <button
                onClick={async () => {
                  await onReloadQuestions();
                }}
                className="w-full py-2 rounded-[14px] bg-[var(--ios-orange-light)] text-[var(--ios-orange)] flex items-center justify-center gap-2"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5" />
                  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                  <path d="M3 21v-5h5" />
                </svg>
                Reload Questions
              </button>
              <p className="text-[12px] text-[var(--ios-text-secondary)] mt-2 text-center">
                Clear cache and reload questions from file
              </p>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-[17px] mb-3">Recent Sessions</h3>
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {sessions
                .slice()
                .reverse()
                .map((session) => (
                  <div
                    key={session.id}
                    className="p-3 rounded-[14px] bg-[var(--ios-background)] flex justify-between items-center"
                  >
                    <div className="flex-1">
                      <p className="text-[15px] text-[var(--ios-text)]">
                        {session.isTest ? "Test" : "Practice"} -{" "}
                        {new Date(session.timestamp).toLocaleDateString()}
                      </p>
                      <p className="text-[13px] text-[var(--ios-text-secondary)]">
                        Progress: {session.currentQuestionIndex}/
                        {session.totalQuestions}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {!session.completed && (
                        <button
                          onClick={() => {
                            onResumeSession(session);
                            onOpenChange(false);
                          }}
                          className="px-4 py-1 rounded-[8px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)] text-[13px]"
                        >
                          Resume
                        </button>
                      )}
                      <button
                        onClick={() => onDeleteSession(session.id)}
                        className="px-4 py-1 rounded-[8px] bg-[var(--ios-red-light)] text-[var(--ios-red)] text-[13px]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
