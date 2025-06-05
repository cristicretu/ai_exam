import { Sun, Moon } from "lucide-react";

interface WelcomeScreenProps {
  containerClass: string;
  cardClass: string;
  isDark: boolean;
  onToggleDarkMode: () => void;
  onStart: (amount: number | "all") => void;
}

export function WelcomeScreen({
  containerClass,
  cardClass,
  isDark,
  onToggleDarkMode,
  onStart,
}: WelcomeScreenProps) {
  return (
    <div
      className={`${containerClass} flex flex-col items-center justify-center p-4`}
    >
      <div
        className={`w-full max-w-3xl ${cardClass} rounded-[18px] overflow-hidden shadow-lg`}
      >
        <div className="px-4 py-3 flex items-center justify-between border-b border-[var(--ios-border)]">
          <div className="w-[60px]" />
          <span className="text-[17px]">Quiz</span>
          <button
            onClick={onToggleDarkMode}
            className="w-[60px] flex justify-end text-[var(--ios-blue)]"
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
        <div className="p-6">
          <h1 className="text-[22px] mb-4">Welcome to the Quiz!</h1>
          <p className="text-[17px] text-[var(--ios-text-secondary)] mb-6">
            How many questions would you like to answer?
          </p>
          <div className="space-y-3">
            <button
              className="w-full text-left py-3.5 px-5 rounded-[14px] text-[17px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
              onClick={() => onStart("all")}
            >
              All Questions
            </button>
            <button
              className="w-full text-left py-3.5 px-5 rounded-[14px] text-[17px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
              onClick={() => onStart(5)}
            >
              5 Questions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
