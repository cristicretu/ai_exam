import { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, Sun, Moon, Info } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface Question {
  question: string;
  answers: string[];
  correct: string | Record<string, string | number>;
  image?: string;
  explanation?: string;
}

interface QuizInterfaceProps {
  containerClass: string;
  cardClass: string;
  currentQuestion: Question;
  currentQuestionIndex: number;
  totalQuestions: number;
  selectedAnswers: string[];
  textAnswer: string;
  orderingAnswers: Record<string, number>;
  matchingAnswers: Record<string, string>;
  isAnswerSubmitted: boolean;
  score: number;
  direction: number;
  focusedAnswerIndex: number;
  isDark: boolean;
  isViewMode: boolean;
  explanations: Record<number, string>;
  loadingExplanations: Record<number, boolean>;
  showInfoExplanation: boolean;
  onPrevious: () => void;
  onToggleDarkMode: () => void;
  onAnswerSelect: (answer: string) => void;
  onTextAnswerChange: (value: string) => void;
  onOrderingAnswerChange: (item: string, order: number) => void;
  onMatchingAnswerChange: (item: string, match: string) => void;
  onSubmit: () => void;
  onNext: () => void;
  onExplain: (questionIndex: number) => void;
  onResumePractice: () => void;
  onViewModeContinue: () => void;
  onToggleInfoExplanation: () => void;
  isCorrectAnswer: (
    answer: string | string[] | Record<string, string | number>,
    question: Question
  ) => boolean;
}

export function QuizInterface({
  containerClass,
  cardClass,
  currentQuestion,
  currentQuestionIndex,
  totalQuestions,
  selectedAnswers,
  textAnswer,
  orderingAnswers,
  matchingAnswers,
  isAnswerSubmitted,
  score,
  direction,
  focusedAnswerIndex,
  isDark,
  isViewMode,
  explanations,
  loadingExplanations,
  showInfoExplanation,
  onPrevious,
  onToggleDarkMode,
  onAnswerSelect,
  onTextAnswerChange,
  onOrderingAnswerChange,
  onMatchingAnswerChange,
  onSubmit,
  onNext,
  onExplain,
  onResumePractice,
  onViewModeContinue,
  onToggleInfoExplanation,
  isCorrectAnswer,
}: QuizInterfaceProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Determine question type
  const getQuestionType = () => {
    if (typeof currentQuestion.correct === "object") {
      const correctObj = currentQuestion.correct as Record<
        string,
        string | number
      >;
      const firstValue = Object.values(correctObj)[0];
      if (typeof firstValue === "number") {
        return "ordering";
      } else {
        return "matching";
      }
    } else if (currentQuestion.answers.length === 0) {
      return "text";
    } else {
      return "multiple-choice";
    }
  };

  const questionType = getQuestionType();

  // For matching questions, get left and right items
  const getMatchingItems = () => {
    if (questionType !== "matching") return { leftItems: [], rightItems: [] };

    if (typeof currentQuestion.correct === "object") {
      // Use the correct object keys as left items and values as right items
      const correctObj = currentQuestion.correct as Record<string, string>;
      const leftItems = Object.keys(correctObj);
      const rightItems = Array.from(new Set(Object.values(correctObj)));
      return { leftItems, rightItems };
    } else {
      // Fallback: parse from answers array (format: "Left - Right")
      const leftItems: string[] = [];
      const rightItems: string[] = [];

      currentQuestion.answers.forEach((answer) => {
        const parts = answer.split(" - ");
        if (parts.length === 2) {
          leftItems.push(parts[0].trim());
          rightItems.push(parts[1].trim());
        }
      });

      return { leftItems, rightItems: Array.from(new Set(rightItems)) };
    }
  };

  const { leftItems, rightItems } = getMatchingItems();

  // Focus input when question changes for text input questions
  useEffect(() => {
    if (currentQuestion && currentQuestion.answers.length === 0) {
      inputRef.current?.focus();
    }
  }, [currentQuestion]);

  return (
    <div
      className={`${containerClass} h-full flex flex-col items-center justify-center p-4 bg-[var(--ios-background)] text-[var(--ios-text)]`}
    >
      <div
        className={`w-full max-w-3xl ${cardClass} rounded-[18px] overflow-hidden shadow-lg`}
      >
        <div className="px-4 py-3 flex items-center justify-between border-b border-[var(--ios-border)]">
          <button
            onClick={onPrevious}
            className={`flex items-center text-[var(--ios-blue)] transition-opacity ${
              currentQuestionIndex === 0 ? "opacity-50" : "opacity-100"
            }`}
            disabled={currentQuestionIndex === 0}
          >
            <ChevronLeft className="w-5 h-5" />
            <span className="text-[17px]">Back</span>
          </button>
          <span className="text-[17px]">Quiz</span>
          <button
            onClick={onToggleDarkMode}
            className="w-[60px] flex justify-end text-[var(--ios-blue)]"
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>

        <div className="p-6 overflow-hidden">
          <div className="text-[17px] text-[var(--ios-text-secondary)] mb-2">
            Question {currentQuestionIndex + 1} of {totalQuestions}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestionIndex}
              initial={{
                opacity: 0,
                x: direction * 20,
                filter: "blur(10px)",
              }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: direction * -20, filter: "blur(10px)" }}
              transition={{
                x: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 },
                filter: { duration: 0.2 },
              }}
              className="relative"
            >
              <div className="flex items-start gap-3 mb-8">
                <p className="text-[22px] flex-1">{currentQuestion.question}</p>
                {/* Always show info icon for now to test */}
                <button
                  onClick={onToggleInfoExplanation}
                  className="mt-1 p-2 rounded-full hover:bg-[var(--ios-background)] transition-colors text-[var(--ios-blue)]"
                  title="Show explanation"
                >
                  <Info size={20} />
                </button>
              </div>

              {currentQuestion.image && (
                <img
                  src={currentQuestion.image.replace("public/", "/")}
                  alt="Question Image"
                  className="w-full h-auto rounded-lg shadow-md mb-8"
                />
              )}

              {showInfoExplanation && (
                <div className="mb-6 p-4 rounded-[14px] bg-[var(--ios-blue-light)] border-l-4 border-[var(--ios-blue)]">
                  <div className="prose dark:prose-invert max-w-none text-[var(--ios-blue)]">
                    {currentQuestion.explanation ? (
                      <ReactMarkdown>
                        {currentQuestion.explanation}
                      </ReactMarkdown>
                    ) : (
                      <p>No explanation available for this question.</p>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {questionType === "multiple-choice" &&
                  // Multiple choice answers
                  currentQuestion.answers.map((answer, index) => (
                    <motion.button
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                      onClick={() => onAnswerSelect(answer)}
                      disabled={isAnswerSubmitted}
                      className={`w-full text-left py-3.5 px-5 rounded-[14px] text-[17px] transition-all outline-none
                        ${
                          selectedAnswers.includes(answer) && !isAnswerSubmitted
                            ? "bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
                            : "bg-[var(--ios-background)]"
                        } ${
                        isAnswerSubmitted &&
                        isCorrectAnswer(answer, currentQuestion)
                          ? "bg-[var(--ios-green-light)] text-[var(--ios-green)]"
                          : ""
                      } ${
                        isAnswerSubmitted &&
                        selectedAnswers.includes(answer) &&
                        !isCorrectAnswer(answer, currentQuestion)
                          ? "bg-[var(--ios-red-light)] text-[var(--ios-red)]"
                          : ""
                      } ${
                        focusedAnswerIndex === index
                          ? "ring-2 ring-[var(--ios-blue)] ring-offset-2"
                          : ""
                      }`}
                    >
                      {String.fromCharCode(97 + index)}) {answer}
                    </motion.button>
                  ))}

                {questionType === "text" && (
                  // Text input for questions without answers
                  <div className="space-y-2">
                    <input
                      ref={inputRef}
                      type="text"
                      value={textAnswer}
                      onChange={(e) => onTextAnswerChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !isAnswerSubmitted &&
                          textAnswer.length > 0
                        ) {
                          e.preventDefault();
                          onSubmit();
                        }
                      }}
                      autoFocus
                      disabled={isAnswerSubmitted}
                      placeholder="Type your answer here..."
                      className={`w-full py-3.5 px-5 rounded-[14px] text-[17px] transition-all
                        border border-[var(--ios-border)] bg-[var(--ios-background)]
                        ${
                          isAnswerSubmitted &&
                          isCorrectAnswer(textAnswer, currentQuestion)
                            ? "bg-[var(--ios-green-light)] text-[var(--ios-green)] border-[var(--ios-green)]"
                            : isAnswerSubmitted
                            ? "bg-[var(--ios-red-light)] text-[var(--ios-red)] border-[var(--ios-red)]"
                            : ""
                        }`}
                    />
                    {isAnswerSubmitted &&
                      !isCorrectAnswer(textAnswer, currentQuestion) && (
                        <p className="text-[var(--ios-red)] text-[15px]">
                          Correct answer: {currentQuestion.correct as string}
                        </p>
                      )}
                  </div>
                )}

                {questionType === "ordering" && (
                  // Ordering questions
                  <div className="space-y-3">
                    <p className="text-[15px] text-[var(--ios-text-secondary)] mb-4">
                      Assign the proper order number to each step:
                    </p>
                    {currentQuestion.answers.map((item, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: index * 0.05 }}
                        className="flex items-center gap-3 p-4 rounded-[14px] bg-[var(--ios-background)]"
                      >
                        <span className="flex-1 text-[17px]">{item}</span>
                        <input
                          type="number"
                          min="1"
                          max={currentQuestion.answers.length}
                          value={orderingAnswers[item] || ""}
                          onChange={(e) =>
                            onOrderingAnswerChange(
                              item,
                              parseInt(e.target.value) || 0
                            )
                          }
                          disabled={isAnswerSubmitted}
                          placeholder="Order"
                          className={`w-20 py-2 px-3 rounded-[8px] text-[15px] text-center border border-[var(--ios-border)]
                            ${
                              isAnswerSubmitted &&
                              typeof currentQuestion.correct === "object" &&
                              (
                                currentQuestion.correct as Record<
                                  string,
                                  number
                                >
                              )[item] === orderingAnswers[item]
                                ? "bg-[var(--ios-green-light)] text-[var(--ios-green)] border-[var(--ios-green)]"
                                : isAnswerSubmitted && orderingAnswers[item]
                                ? "bg-[var(--ios-red-light)] text-[var(--ios-red)] border-[var(--ios-red)]"
                                : "bg-[var(--ios-background)]"
                            }`}
                        />
                      </motion.div>
                    ))}
                  </div>
                )}

                {questionType === "matching" && (
                  // Matching questions - Two column interface
                  <div className="space-y-3">
                    <p className="text-[15px] text-[var(--ios-text-secondary)] mb-4">
                      Click items from both columns to create matches. Click a
                      matched item to remove its connection:
                    </p>
                    <div className="grid grid-cols-2 gap-6">
                      {/* Left Column */}
                      <div className="space-y-2">
                        <h4 className="text-[15px] font-medium text-[var(--ios-text-secondary)] mb-3">
                          Items
                        </h4>
                        {leftItems.map((leftItem, index) => (
                          <motion.button
                            key={index}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              duration: 0.2,
                              delay: index * 0.05,
                            }}
                            onClick={() => {
                              if (!isAnswerSubmitted) {
                                const currentMatch = matchingAnswers[leftItem];
                                if (currentMatch) {
                                  // Remove existing match
                                  onMatchingAnswerChange(leftItem, "");
                                }
                              }
                            }}
                            disabled={isAnswerSubmitted}
                            className={`w-full text-left py-3 px-4 rounded-[12px] text-[16px] transition-all border
                                ${
                                  matchingAnswers[leftItem]
                                    ? "bg-[var(--ios-blue-light)] text-[var(--ios-blue)] border-[var(--ios-blue)]"
                                    : "bg-[var(--ios-background)] border-[var(--ios-border)] hover:bg-[var(--ios-blue-light)] hover:text-[var(--ios-blue)]"
                                }
                                ${
                                  isAnswerSubmitted &&
                                  typeof currentQuestion.correct === "object" &&
                                  (
                                    currentQuestion.correct as Record<
                                      string,
                                      string
                                    >
                                  )[leftItem] === matchingAnswers[leftItem]
                                    ? "bg-[var(--ios-green-light)] text-[var(--ios-green)] border-[var(--ios-green)]"
                                    : isAnswerSubmitted &&
                                      matchingAnswers[leftItem]
                                    ? "bg-[var(--ios-red-light)] text-[var(--ios-red)] border-[var(--ios-red)]"
                                    : ""
                                }`}
                          >
                            {leftItem}
                            {matchingAnswers[leftItem] && (
                              <div className="text-[13px] opacity-70 mt-1">
                                → {matchingAnswers[leftItem]}
                              </div>
                            )}
                          </motion.button>
                        ))}
                      </div>

                      {/* Right Column */}
                      <div className="space-y-2">
                        <h4 className="text-[15px] font-medium text-[var(--ios-text-secondary)] mb-3">
                          Matches
                        </h4>
                        {rightItems.map((rightItem, index) => (
                          <motion.button
                            key={index}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              duration: 0.2,
                              delay: index * 0.05,
                            }}
                            onClick={() => {
                              if (!isAnswerSubmitted) {
                                // Find the first unmatched left item and match it
                                const unmatchedLeft = leftItems.find(
                                  (leftItem) => !matchingAnswers[leftItem]
                                );
                                if (unmatchedLeft) {
                                  // Remove any existing match for this right item
                                  const currentLeftWithThisRight = Object.keys(
                                    matchingAnswers
                                  ).find(
                                    (key) => matchingAnswers[key] === rightItem
                                  );
                                  if (currentLeftWithThisRight) {
                                    onMatchingAnswerChange(
                                      currentLeftWithThisRight,
                                      ""
                                    );
                                  }
                                  // Create new match
                                  onMatchingAnswerChange(
                                    unmatchedLeft,
                                    rightItem
                                  );
                                }
                              }
                            }}
                            disabled={isAnswerSubmitted}
                            className={`w-full text-left py-3 px-4 rounded-[12px] text-[16px] transition-all border
                                ${
                                  Object.values(matchingAnswers).includes(
                                    rightItem
                                  )
                                    ? "bg-[var(--ios-blue-light)] text-[var(--ios-blue)] border-[var(--ios-blue)]"
                                    : "bg-[var(--ios-background)] border-[var(--ios-border)] hover:bg-[var(--ios-blue-light)] hover:text-[var(--ios-blue)]"
                                }`}
                          >
                            {rightItem}
                            {Object.values(matchingAnswers).includes(
                              rightItem
                            ) && (
                              <div className="text-[13px] opacity-70 mt-1">
                                ←{" "}
                                {Object.keys(matchingAnswers).find(
                                  (key) => matchingAnswers[key] === rightItem
                                )}
                              </div>
                            )}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="px-6 py-4 flex justify-between items-center border-t border-[#E5E5EA]">
          {isViewMode ? (
            <div className="text-[17px] text-[var(--ios-text-secondary)]">
              View Mode
            </div>
          ) : (
            <div className="text-[17px] text-[var(--ios-text-secondary)]">
              Score: {score}/{totalQuestions}
            </div>
          )}
          <div className="flex gap-2">
            {/* Always show main action buttons (submit/next/explain) regardless of view mode */}
            {isAnswerSubmitted &&
              !isCorrectAnswer(
                questionType === "multiple-choice"
                  ? selectedAnswers
                  : questionType === "text"
                  ? textAnswer
                  : questionType === "ordering"
                  ? orderingAnswers
                  : matchingAnswers,
                currentQuestion
              ) &&
              (!explanations[currentQuestionIndex] ? (
                <button
                  onClick={() => onExplain(currentQuestionIndex)}
                  disabled={loadingExplanations[currentQuestionIndex]}
                  className="px-7 py-2.5 rounded-[14px] text-[17px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
                >
                  {loadingExplanations[currentQuestionIndex]
                    ? "Loading..."
                    : "Explain"}
                </button>
              ) : null)}

            {!isAnswerSubmitted ? (
              <button
                onClick={onSubmit}
                disabled={
                  questionType === "multiple-choice"
                    ? selectedAnswers.length === 0
                    : questionType === "text"
                    ? !textAnswer.trim()
                    : questionType === "ordering"
                    ? Object.keys(orderingAnswers).length !==
                      currentQuestion.answers.length
                    : questionType === "matching"
                    ? Object.keys(matchingAnswers).length !== leftItems.length
                    : true
                }
                className={`px-7 py-2.5 rounded-[14px] text-[17px] transition-all
                  ${
                    (questionType === "multiple-choice" &&
                      selectedAnswers.length === 0) ||
                    (questionType === "text" && !textAnswer.trim()) ||
                    (questionType === "ordering" &&
                      Object.keys(orderingAnswers).length !==
                        currentQuestion.answers.length) ||
                    (questionType === "matching" &&
                      Object.keys(matchingAnswers).length !== leftItems.length)
                      ? "bg-[var(--ios-background)] text-[var(--ios-text-secondary)]"
                      : "bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
                  }`}
              >
                Submit
              </button>
            ) : (
              <>
                {/* Show different buttons based on view mode after submission */}
                {isViewMode ? (
                  <>
                    <button
                      onClick={onViewModeContinue}
                      className="px-7 py-2.5 rounded-[14px] text-[17px] bg-[var(--ios-green-light)] text-[var(--ios-green)]"
                    >
                      Continue Viewing
                    </button>
                    <button
                      onClick={onResumePractice}
                      className="px-7 py-2.5 rounded-[14px] text-[17px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
                    >
                      Resume Practice
                    </button>
                  </>
                ) : (
                  <button
                    onClick={onNext}
                    className="px-7 py-2.5 rounded-[14px] text-[17px] bg-[var(--ios-blue-light)] text-[var(--ios-blue)]"
                  >
                    Next Question
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {isAnswerSubmitted && explanations[currentQuestionIndex] && (
          <div className="px-6 pb-4">
            <div className="explanation incorrect prose dark:prose-invert max-w-none">
              <ReactMarkdown>
                {explanations[currentQuestionIndex]}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
