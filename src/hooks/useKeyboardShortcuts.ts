import { useEffect } from "react";

interface Question {
  question: string;
  answers: string[];
  correct: string | Record<string, string | number>;
  image?: string;
  explanation?: string;
}

interface UseKeyboardShortcutsProps {
  currentQuestion: Question | null;
  focusedAnswerIndex: number;
  isAnswerSubmitted: boolean;
  selectedAnswers: string[];
  textAnswer: string;
  explanations: Record<number, string>;
  currentQuestionIndex: number;
  onAnswerSelect: (answer: string) => void;
  onSubmit: () => void;
  onNext: () => void;
  setFocusedAnswerIndex: (index: number) => void;
}

export function useKeyboardShortcuts({
  currentQuestion,
  focusedAnswerIndex,
  isAnswerSubmitted,
  selectedAnswers,
  textAnswer,
  explanations,
  currentQuestionIndex,
  onAnswerSelect,
  onSubmit,
  onNext,
  setFocusedAnswerIndex,
}: UseKeyboardShortcutsProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle shortcuts if we're in any input field, textarea, or contenteditable element
      const target = e.target as Element;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target.isContentEditable ||
        target.getAttribute("contenteditable") === "true" ||
        target.closest('[contenteditable="true"]') ||
        target.closest("input") ||
        target.closest("textarea")
      ) {
        return;
      }

      if (!currentQuestion) return;

      switch (e.key) {
        case "Enter":
          // Submit answer or go to next question
          if (isAnswerSubmitted) {
            // Only proceed if there's an explanation or if it's not required
            // if (
            //   explanations[currentQuestionIndex] ||
            //   !currentQuestion.correct
            // ) {
            //   onNext();
            // }
          } else if (
            (currentQuestion.answers.length > 0 &&
              selectedAnswers.length > 0) ||
            (currentQuestion.answers.length === 0 && textAnswer.length > 0)
          ) {
            onSubmit();
          }
          break;

        case " ": // Space
          if (
            currentQuestion.answers.length > 0 &&
            focusedAnswerIndex >= 0 &&
            !isAnswerSubmitted
          ) {
            e.preventDefault(); // Prevent page scroll
            onAnswerSelect(currentQuestion.answers[focusedAnswerIndex]);
          }
          break;

        case "ArrowUp":
          if (currentQuestion.answers.length > 0) {
            e.preventDefault();
            setFocusedAnswerIndex(
              focusedAnswerIndex <= 0
                ? currentQuestion.answers.length - 1
                : focusedAnswerIndex - 1
            );
          }
          break;

        case "ArrowDown":
          if (currentQuestion.answers.length > 0) {
            e.preventDefault();
            setFocusedAnswerIndex(
              focusedAnswerIndex >= currentQuestion.answers.length - 1
                ? 0
                : focusedAnswerIndex + 1
            );
          }
          break;

        case "Tab":
          if (currentQuestion.answers.length > 0) {
            e.preventDefault();
            if (e.shiftKey) {
              setFocusedAnswerIndex(
                focusedAnswerIndex <= 0
                  ? currentQuestion.answers.length - 1
                  : focusedAnswerIndex - 1
              );
            } else {
              setFocusedAnswerIndex(
                focusedAnswerIndex >= currentQuestion.answers.length - 1
                  ? 0
                  : focusedAnswerIndex + 1
              );
            }
          }
          break;

        // Number keys 1-9 for quick answer selection
        default:
          const num = parseInt(e.key);
          if (
            !isAnswerSubmitted &&
            currentQuestion.answers.length > 0 &&
            num >= 1 &&
            num <= currentQuestion.answers.length
          ) {
            onAnswerSelect(currentQuestion.answers[num - 1]);
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentQuestion,
    focusedAnswerIndex,
    isAnswerSubmitted,
    selectedAnswers,
    textAnswer,
    explanations,
    currentQuestionIndex,
    onAnswerSelect,
    onSubmit,
    onNext,
    setFocusedAnswerIndex,
  ]);
}
