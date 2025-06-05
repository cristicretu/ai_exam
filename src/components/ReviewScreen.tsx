interface Question {
  question: string;
  answers: string[];
  correct: string | Record<string, string | number>;
  image?: string;
  explanation?: string;
}

interface ReviewScreenProps {
  containerClass: string;
  cardClass: string;
  wrongAnswers: Array<[Question, string]>;
  onPlayAgain: () => void;
}

export function ReviewScreen({
  containerClass,
  cardClass,
  wrongAnswers,
  onPlayAgain,
}: ReviewScreenProps) {
  return (
    <div className={`${containerClass} p-4`}>
      <div
        className={`w-full max-w-3xl mx-auto ${cardClass} rounded-[18px] overflow-hidden shadow-lg`}
      >
        <div className="px-4 py-3 border-b border-[var(--ios-border)]">
          <h2 className="text-[17px] font-semibold">Review Wrong Answers</h2>
        </div>
        <div className="p-6">
          {wrongAnswers.map(([question, userAnswer], index) => (
            <div key={index} className="mb-6 last:mb-0">
              <p className="text-[17px] mb-3">{question.question}</p>
              <div className="space-y-2">
                {question.answers.map((answer, i) => (
                  <div
                    key={i}
                    className={`py-3 px-4 rounded-[14px] text-[15px] ${
                      typeof question.correct === "string" &&
                      answer === question.correct
                        ? "bg-[var(--ios-green-light)] text-[var(--ios-green)]"
                        : answer === userAnswer
                        ? "bg-[var(--ios-red-light)] text-[var(--ios-red)]"
                        : "bg-[var(--ios-background)]"
                    }`}
                  >
                    {answer}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="px-6 py-4 border-t border-[#E5E5EA]">
          <button
            className="w-full py-2.5 rounded-[14px] text-[17px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
            onClick={onPlayAgain}
          >
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
