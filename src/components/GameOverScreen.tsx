import { Session } from "../types";

interface GameOverScreenProps {
  containerClass: string;
  cardClass: string;
  score: number;
  wrongAnswers: Array<[any, string]>;
  currentSession: Session | null;
  onShowReview: () => void;
  onStartAgain: () => void;
  onBackToMenu: () => void;
  onOpenSettings: () => void;
}

export function GameOverScreen({
  containerClass,
  cardClass,
  score,
  wrongAnswers,
  currentSession,
  onShowReview,
  onStartAgain,
  onBackToMenu,
  onOpenSettings,
}: GameOverScreenProps) {
  const totalQuestions = currentSession?.totalQuestions || 0;
  const percentage = (score / totalQuestions) * 100;
  const wrongCount = wrongAnswers.length;
  const correctCount = score;

  return (
    <div className={`${containerClass} flex flex-col items-center gap-4 p-4`}>
      <div
        className={`w-full max-w-3xl ${cardClass} rounded-[18px] overflow-hidden shadow-lg p-6`}
      >
        <h2 className="text-[22px] font-semibold mb-6">Session Complete!</h2>

        <div className="space-y-4 mb-8">
          <div className="flex justify-between items-center py-2 border-b border-[var(--ios-border)]">
            <span className="text-[var(--ios-text-secondary)]">
              Session Type
            </span>
            <span className="font-medium">
              {currentSession?.isTest ? "Test" : "Practice"}
            </span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-[var(--ios-border)]">
            <span className="text-[var(--ios-text-secondary)]">
              Questions Completed
            </span>
            <span className="font-medium">{totalQuestions}</span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-[var(--ios-border)]">
            <span className="text-[var(--ios-text-secondary)]">
              Correct Answers
            </span>
            <span className="text-[var(--ios-green)]">{correctCount}</span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-[var(--ios-border)]">
            <span className="text-[var(--ios-text-secondary)]">
              Wrong Answers
            </span>
            <span className="text-[var(--ios-red)]">{wrongCount}</span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-[var(--ios-border)]">
            <span className="text-[var(--ios-text-secondary)]">
              Final Score
            </span>
            <span className="text-[var(--ios-blue)] font-semibold">
              {percentage.toFixed(1)}%
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {wrongCount > 0 && (
            <button
              className="w-full py-3 rounded-[14px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
              onClick={onShowReview}
            >
              Review Mistakes
            </button>
          )}
          <button
            className="w-full py-3 rounded-[14px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
            onClick={() => {
              if (currentSession?.isTest) {
                onOpenSettings();
              } else {
                onStartAgain();
              }
            }}
          >
            {currentSession?.isTest ? "Start New Test" : "Practice Again"}
          </button>
          <button
            className="w-full py-3 rounded-[14px] border border-[var(--ios-border)]"
            onClick={onBackToMenu}
          >
            Back to Menu
          </button>
        </div>
      </div>
    </div>
  );
}
