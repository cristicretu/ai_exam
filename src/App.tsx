import { useState, useEffect } from "react";
import "./ios.css";
import "./App.css";
import { Session } from "./types";
import { storage } from "./utils/storage";
import { getExplanation } from "./utils/ai";
import { CommandPalette } from "./components/CommandPalette";
import { LoadingScreen } from "./components/LoadingScreen";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { QuizInterface } from "./components/QuizInterface";
import { GameOverScreen } from "./components/GameOverScreen";
import { ReviewScreen } from "./components/ReviewScreen";
import { SettingsDialog } from "./components/SettingsDialog";
import { HelpDialog } from "./components/HelpDialog";
import { ControlPanel } from "./components/ControlPanel";
import { ChatInterface } from "./components/ChatInterface";
import { Toast } from "./components/Toast";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { questionCache } from "./utils/questionCache";
import questionsDataEn from "../public/questions.json";
import questionsDataRo from "../public/questions_romana.json";

interface Question {
  question: string;
  answers: string[];
  correct: string | Record<string, string | number>; // Can be like "a", "bc", "ad", or a direct answer, or an object for ordering/matching
  image?: string; // Optional image URL
  explanation?: string; // Explanation from JSON data
}

function App() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([]);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [direction, setDirection] = useState(0);
  const [wrongAnswers, setWrongAnswers] = useState<Array<[Question, string]>>(
    []
  );
  const [showReview, setShowReview] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [numberOfQuestions, setNumberOfQuestions] = useState<number | "all">(
    "all"
  );
  const [isDark, setIsDark] = useState(false);
  const [textAnswer, setTextAnswer] = useState<string>("");
  const [focusedAnswerIndex, setFocusedAnswerIndex] = useState<number>(-1);
  const [answeredQuestions, setAnsweredQuestions] = useState<Set<number>>(
    new Set()
  );
  const [orderingAnswers, setOrderingAnswers] = useState<
    Record<string, number>
  >({});
  const [matchingAnswers, setMatchingAnswers] = useState<
    Record<string, string>
  >({});
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [testQuestionCount, setTestQuestionCount] = useState(69);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [explanations, setExplanations] = useState<Record<number, string>>({});
  const [loadingExplanations, setLoadingExplanations] = useState<
    Record<number, boolean>
  >({});
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const [previousQuestionIndex, setPreviousQuestionIndex] = useState<
    number | null
  >(null);
  const [showInfoExplanation, setShowInfoExplanation] = useState(false);
  const [reloadSuccess, setReloadSuccess] = useState(false);
  const [questionCourse, setQuestionCourse] = useState<"ai" | "romana">(
    "romana"
  );

  // Styling constants
  const containerClass =
    "min-h-screen bg-[var(--ios-background)] text-[var(--ios-text)]";
  const cardClass =
    "bg-[var(--ios-card-background)] border border-[var(--ios-border)]";

  // Helper function to get current question data
  const getCurrentQuestionData = () => {
    return questionCourse === "ai" ? questionsDataEn : questionsDataRo;
  };

  useEffect(() => {
    const loadQuestions = async () => {
      try {
        // Try to get questions from cache first
        const cachedQuestions = await questionCache.getCachedQuestions();
        if (cachedQuestions) {
          console.log("Using cached questions:", cachedQuestions.length);
          setQuestions(cachedQuestions as Question[]);
          return;
        }

        // If not in cache, use the imported data
        console.log(
          "Using imported questions:",
          getCurrentQuestionData().length
        );
        setQuestions(getCurrentQuestionData() as Question[]);
        console.log(
          "Questions loaded, new count:",
          getCurrentQuestionData().length
        );

        // Cache the questions for future use
        await questionCache.cacheQuestions(
          getCurrentQuestionData() as Question[]
        );
      } catch (error: unknown) {
        console.error("Error loading questions:", error);
        if (error instanceof Error) {
          console.error("Error details:", {
            message: error.message,
            stack: error.stack,
          });
        }
      }
    };

    loadQuestions();
  }, [questionCourse]);

  useEffect(() => {
    // Check for saved theme preference, fallback to system preference
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) {
      const isDarkMode = savedTheme === "dark";
      setIsDark(isDarkMode);
      if (isDarkMode) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setIsDark(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  // Initialize storage on mount
  useEffect(() => {
    storage.init();
  }, []);

  // Load sessions from file
  useEffect(() => {
    const loadSavedSessions = async () => {
      try {
        const { sessions: savedSessions, currentSessionId } =
          await storage.loadSessions();
        if (savedSessions.length) {
          setSessions(savedSessions);

          if (currentSessionId) {
            const currentSession = savedSessions.find(
              (s) => s.id === currentSessionId
            );
            if (currentSession && !currentSession.completed) {
              setCurrentSession(currentSession);
              setCurrentQuestionIndex(currentSession.currentQuestionIndex);
              setScore(currentSession.score);
              setAnsweredQuestions(new Set(currentSession.answeredQuestions));
            }
          }
        }
      } catch (error) {
        console.error("Error loading sessions:", error);
      }
    };

    loadSavedSessions();
  }, []);

  // Save sessions to file when updated
  useEffect(() => {
    const saveSessionsToFile = async () => {
      try {
        await storage.saveSessions(sessions, currentSession?.id);
      } catch (error) {
        console.error("Error saving sessions:", error);
      }
    };

    saveSessionsToFile();
  }, [sessions, currentSession]);

  const handleStart = (amount: number | "all") => {
    setNumberOfQuestions(amount);
    setCurrentQuestionIndex(0);
    setScore(0);
    setWrongAnswers([]);
    setShowReview(false);
    setGameOver(false);
    setAnsweredQuestions(new Set());
    setSelectedAnswers([]);
    setTextAnswer("");
    setOrderingAnswers({});
    setMatchingAnswers({});
  };

  const currentQuestion = currentSession
    ? questions[currentSession.questionIds[currentQuestionIndex]]
    : questions[currentQuestionIndex];

  const handleAnswerSelect = (answer: string) => {
    if (!isAnswerSubmitted) {
      setSelectedAnswers((prev) => {
        if (prev.includes(answer)) {
          return prev.filter((a) => a !== answer);
        } else {
          return [...prev, answer];
        }
      });
    }
  };

  const handleOrderingAnswerChange = (item: string, order: number) => {
    if (!isAnswerSubmitted) {
      setOrderingAnswers((prev) => ({
        ...prev,
        [item]: order,
      }));
    }
  };

  const handleMatchingAnswerChange = (item: string, match: string) => {
    if (!isAnswerSubmitted) {
      setMatchingAnswers((prev) => ({
        ...prev,
        [item]: match,
      }));
    }
  };

  const isCorrectAnswer = (
    answer: string | string[] | Record<string, string | number>,
    question: Question
  ): boolean => {
    // Check if this is an ordering or matching question
    if (typeof question.correct === "object") {
      if (typeof answer === "object" && !Array.isArray(answer)) {
        // For ordering/matching questions, compare the answer object with correct object
        const correctObj = question.correct as Record<string, string | number>;
        const answerObj = answer as Record<string, string | number>;

        // Check if all keys match and values are correct
        const correctKeys = Object.keys(correctObj);
        const answerKeys = Object.keys(answerObj);

        if (correctKeys.length !== answerKeys.length) return false;

        for (const key of correctKeys) {
          if (!(key in answerObj) || answerObj[key] !== correctObj[key]) {
            return false;
          }
        }
        return true;
      }
      return false;
    }

    // Original logic for string-based correct answers
    const correctStr = question.correct as string;

    if (question.answers.length === 0) {
      // For text input questions
      return answer.toString().toLowerCase() === correctStr.toLowerCase();
    }

    // For multiple choice questions
    if (Array.isArray(answer)) {
      // Convert selected answers to letters (a, b, c, etc.)
      const selectedLetters = answer
        .map((ans) => String.fromCharCode(97 + question.answers.indexOf(ans)))
        .sort()
        .join("");
      // Sort the correct letters to match regardless of order
      const correctLetters = correctStr.split("").sort().join("");
      return selectedLetters === correctLetters;
    } else {
      const answerIndex = question.answers.indexOf(answer as string);
      const correctLetters = correctStr.split("");
      return correctLetters.includes(String.fromCharCode(97 + answerIndex));
    }
  };

  const handleSubmit = async () => {
    // Check if we have any answers
    const hasAnswer =
      selectedAnswers.length > 0 ||
      textAnswer.trim() !== "" ||
      Object.keys(orderingAnswers).length > 0 ||
      Object.keys(matchingAnswers).length > 0;

    if (!hasAnswer || isAnswerSubmitted) return;

    setIsAnswerSubmitted(true);

    if (!answeredQuestions.has(currentQuestionIndex)) {
      let userAnswer: string | string[] | Record<string, string | number>;
      let userAnswerDisplay: string;

      if (typeof currentQuestion.correct === "object") {
        // Ordering or matching question
        if (Object.keys(orderingAnswers).length > 0) {
          userAnswer = orderingAnswers;
          userAnswerDisplay = JSON.stringify(orderingAnswers);
        } else {
          userAnswer = matchingAnswers;
          userAnswerDisplay = JSON.stringify(matchingAnswers);
        }
      } else if (currentQuestion.answers.length === 0) {
        // Text input question
        userAnswer = textAnswer;
        userAnswerDisplay = textAnswer;
      } else {
        // Multiple choice question
        userAnswer = selectedAnswers;
        userAnswerDisplay = selectedAnswers.join(", ");
      }

      if (isCorrectAnswer(userAnswer, currentQuestion)) {
        setScore((prev) => prev + 1);
      } else {
        setWrongAnswers((prev) => [
          ...prev,
          [currentQuestion, userAnswerDisplay],
        ]);
      }
      setAnsweredQuestions((prev) => new Set(prev).add(currentQuestionIndex));
    }

    const newExplanations: Record<number, string> = {};

    // Get explanations for each answered question
    for (const [index, answer] of Object.entries(selectedAnswers)) {
      const question = questions[parseInt(index)];
      const explanation = await getExplanation(
        question.question,
        answer,
        typeof question.correct === "object"
          ? JSON.stringify(question.correct)
          : question.correct,
        question.answers
      );
      newExplanations[parseInt(index)] = explanation;
    }

    setExplanations(newExplanations);
  };

  const handleNext = () => {
    const maxQuestions =
      numberOfQuestions === "all"
        ? questions.length
        : Math.min(numberOfQuestions, questions.length);

    if (currentQuestionIndex < maxQuestions - 1) {
      setDirection(1);
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswers([]);
      setTextAnswer("");
      setOrderingAnswers({});
      setMatchingAnswers({});
      setIsAnswerSubmitted(false);
    } else {
      setGameOver(true);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setDirection(-1);
      setCurrentQuestionIndex((prev) => prev - 1);
      setSelectedAnswers([]);
      setTextAnswer("");
      setOrderingAnswers({});
      setMatchingAnswers({});
      setIsAnswerSubmitted(false);
    }
  };

  const toggleDarkMode = () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);
    document.documentElement.classList.toggle("dark");

    // Save theme preference to localStorage
    localStorage.setItem("theme", newIsDark ? "dark" : "light");
  };

  // Use keyboard shortcuts hook
  useKeyboardShortcuts({
    currentQuestion,
    focusedAnswerIndex,
    isAnswerSubmitted,
    selectedAnswers,
    textAnswer,
    explanations,
    currentQuestionIndex,
    onAnswerSelect: handleAnswerSelect,
    onSubmit: handleSubmit,
    onNext: handleNext,
    setFocusedAnswerIndex,
  });

  // Reset focused answer when question changes
  useEffect(() => {
    setFocusedAnswerIndex(-1);
    setShowInfoExplanation(false);
  }, [currentQuestionIndex]);

  const createNewSession = (questionCount: number, isTest: boolean = false) => {
    let questionIds: number[];
    if (isTest) {
      // Create random sample for test
      const allIndices = Array.from({ length: questions.length }, (_, i) => i);
      questionIds = [];
      const count = Math.min(questionCount, questions.length);

      while (questionIds.length < count) {
        const randomIndex = Math.floor(Math.random() * allIndices.length);
        questionIds.push(allIndices[randomIndex]);
        allIndices.splice(randomIndex, 1);
      }
    } else {
      // Sequential questions for practice
      questionIds = Array.from(
        { length: Math.min(questionCount, questions.length) },
        (_, i) => i
      );
    }

    const newSession: Session = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      totalQuestions: questionIds.length,
      currentQuestionIndex: 0,
      score: 0,
      isTest,
      questionIds,
      answeredQuestions: [],
      completed: false,
    };

    setSessions((prev) => [...prev, newSession]);
    setCurrentSession(newSession);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnsweredQuestions(new Set());
    setWrongAnswers([]);
    setShowReview(false);
    setGameOver(false);
  };

  const resumeSession = (session: Session) => {
    setCurrentSession(session);
    setCurrentQuestionIndex(session.currentQuestionIndex);
    setScore(session.score);
    setAnsweredQuestions(new Set(session.answeredQuestions));
  };

  // Update the current session progress
  useEffect(() => {
    if (currentSession) {
      const updatedSession = {
        ...currentSession,
        currentQuestionIndex,
        score,
        answeredQuestions: Array.from(answeredQuestions),
        completed: gameOver,
      };
      setSessions((prev) =>
        prev.map((s) => (s.id === currentSession.id ? updatedSession : s))
      );
      setCurrentSession(updatedSession);
    }
  }, [currentQuestionIndex, score, answeredQuestions, gameOver]);

  // Add delete session function
  const deleteSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (currentSession?.id === sessionId) {
      setCurrentSession(null);
    }
  };

  const reloadQuestions = async () => {
    try {
      console.log("Reloading questions from file...");

      // Clear the question cache
      await questionCache.clearCache();

      // Load questions directly from the imported data
      console.log("Loading fresh questions:", getCurrentQuestionData().length);
      setQuestions(getCurrentQuestionData() as Question[]);

      // Cache the questions for future use
      await questionCache.cacheQuestions(
        getCurrentQuestionData() as Question[]
      );

      console.log("Questions reloaded successfully");
      setReloadSuccess(true);
    } catch (error: unknown) {
      console.error("Error reloading questions:", error);
      if (error instanceof Error) {
        console.error("Error details:", {
          message: error.message,
          stack: error.stack,
        });
      }
    }
  };

  const switchCourse = async (newCourse: "ai" | "romana") => {
    try {
      console.log("Switching course to:", newCourse);
      console.log("Current question count:", questions.length);

      // Clear the question cache
      await questionCache.clearCache();

      // Reset current session and game state
      setCurrentSession(null);
      setCurrentQuestionIndex(0);
      setScore(0);
      setAnsweredQuestions(new Set());
      setWrongAnswers([]);
      setShowReview(false);
      setGameOver(false);
      setSelectedAnswers([]);
      setTextAnswer("");
      setOrderingAnswers({});
      setMatchingAnswers({});
      setIsAnswerSubmitted(false);

      // Update the course
      setQuestionCourse(newCourse);

      console.log("Course switched successfully to:", newCourse);
      console.log(
        "New dataset will have questions:",
        newCourse === "ai" ? questionsDataEn.length : questionsDataRo.length
      );
      setReloadSuccess(true);
    } catch (error: unknown) {
      console.error("Error switching course:", error);
      if (error instanceof Error) {
        console.error("Error details:", {
          message: error.message,
          stack: error.stack,
        });
      }
    }
  };

  const handleExplain = async (questionIndex: number) => {
    if (loadingExplanations[questionIndex]) return;

    setLoadingExplanations((prev) => ({ ...prev, [questionIndex]: true }));

    const question = questions[questionIndex];
    let userAnswer: string;

    if (typeof question.correct === "object") {
      // Ordering or matching question
      if (Object.keys(orderingAnswers).length > 0) {
        userAnswer = JSON.stringify(orderingAnswers);
      } else {
        userAnswer = JSON.stringify(matchingAnswers);
      }
    } else if (question.answers.length === 0) {
      // Text input question
      userAnswer = textAnswer;
    } else {
      // Multiple choice question
      userAnswer = selectedAnswers.join(", ");
    }

    try {
      const explanation = await getExplanation(
        question.question,
        userAnswer,
        typeof question.correct === "object"
          ? JSON.stringify(question.correct)
          : question.correct,
        question.answers
      );
      setExplanations((prev) => ({ ...prev, [questionIndex]: explanation }));
    } catch (error) {
      console.error("Failed to get explanation:", error);
    } finally {
      setLoadingExplanations((prev) => ({ ...prev, [questionIndex]: false }));
    }
  };

  // Add keyboard shortcut for command palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Add command palette handler
  const handleQuestionSelect = (index: number) => {
    if (!isViewMode) {
      setPreviousQuestionIndex(currentQuestionIndex);
    }
    setCurrentQuestionIndex(index);
    setSelectedAnswers([]);
    setTextAnswer("");
    setOrderingAnswers({});
    setMatchingAnswers({});
    setIsAnswerSubmitted(false);
    setShowInfoExplanation(false);
    setIsViewMode(true);
  };

  // Add handler for resuming practice
  const handleResumePractice = () => {
    setIsViewMode(false);
    if (currentSession) {
      if (previousQuestionIndex !== null) {
        setCurrentQuestionIndex(previousQuestionIndex);
        setPreviousQuestionIndex(null);
      }
    } else {
      createNewSession(questions.length);
    }
  };

  // Add handler for continuing in view mode
  const handleViewModeContinue = () => {
    // Move to next question but stay in view mode
    setCurrentQuestionIndex((prev) => prev + 1);
    setSelectedAnswers([]);
    setTextAnswer("");
    setOrderingAnswers({});
    setMatchingAnswers({});
    setIsAnswerSubmitted(false);
    setShowInfoExplanation(false);
    // Stay in view mode (don't change setIsViewMode)
  };

  if (!questions.length) {
    return <LoadingScreen containerClass={containerClass} />;
  }

  if (!currentQuestion) {
    return (
      <WelcomeScreen
        containerClass={containerClass}
        cardClass={cardClass}
        isDark={isDark}
        onToggleDarkMode={toggleDarkMode}
        onStart={handleStart}
      />
    );
  }

  if (showReview) {
    return (
      <ReviewScreen
        containerClass={containerClass}
        cardClass={cardClass}
        wrongAnswers={wrongAnswers}
        onPlayAgain={() => handleStart(numberOfQuestions)}
      />
    );
  }

  if (gameOver) {
    return (
      <GameOverScreen
        containerClass={containerClass}
        cardClass={cardClass}
        score={score}
        wrongAnswers={wrongAnswers}
        currentSession={currentSession}
        onShowReview={() => setShowReview(true)}
        onStartAgain={() => handleStart(numberOfQuestions)}
        onBackToMenu={() => {
          setCurrentSession(null);
          setIsSettingsOpen(true);
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
    );
  }

  // Determine if current answer is correct
  const getUserAnswer = () => {
    if (typeof currentQuestion.correct === "object") {
      if (Object.keys(orderingAnswers).length > 0) {
        return orderingAnswers;
      } else {
        return matchingAnswers;
      }
    } else if (currentQuestion.answers.length === 0) {
      return textAnswer;
    } else {
      return selectedAnswers;
    }
  };

  const currentUserAnswer = getUserAnswer();
  const currentIsCorrect = isAnswerSubmitted
    ? isCorrectAnswer(currentUserAnswer, currentQuestion)
    : undefined;

  return (
    <>
      <div className={`${containerClass} p-8`}>
        <div
          className={`${cardClass} rounded-[18px] overflow-hidden shadow-lg flex h-[85vh] max-w-7xl mx-auto `}
        >
          <div className="w-[45%] flex flex-col h-full">
            <QuizInterface
              containerClass=""
              cardClass=""
              currentQuestion={currentQuestion}
              currentQuestionIndex={currentQuestionIndex}
              totalQuestions={
                currentSession?.totalQuestions || questions.length
              }
              selectedAnswers={selectedAnswers}
              textAnswer={textAnswer}
              orderingAnswers={orderingAnswers}
              matchingAnswers={matchingAnswers}
              isAnswerSubmitted={isAnswerSubmitted}
              score={score}
              direction={direction}
              focusedAnswerIndex={focusedAnswerIndex}
              isDark={isDark}
              isViewMode={isViewMode}
              explanations={explanations}
              loadingExplanations={loadingExplanations}
              showInfoExplanation={showInfoExplanation}
              onPrevious={handlePrevious}
              onToggleDarkMode={toggleDarkMode}
              onAnswerSelect={handleAnswerSelect}
              onTextAnswerChange={setTextAnswer}
              onOrderingAnswerChange={handleOrderingAnswerChange}
              onMatchingAnswerChange={handleMatchingAnswerChange}
              onSubmit={handleSubmit}
              onNext={handleNext}
              onExplain={handleExplain}
              onResumePractice={handleResumePractice}
              onViewModeContinue={handleViewModeContinue}
              onToggleInfoExplanation={() =>
                setShowInfoExplanation(!showInfoExplanation)
              }
              isCorrectAnswer={isCorrectAnswer}
            />
          </div>

          <div className="w-[55%] h-full">
            <ChatInterface
              currentQuestion={currentQuestion}
              currentQuestionIndex={currentQuestionIndex}
              userAnswer={currentUserAnswer}
              isCorrect={currentIsCorrect}
            />
          </div>
        </div>
      </div>

      <ControlPanel
        onSettingsClick={() => setIsSettingsOpen(true)}
        onHelpClick={() => setIsHelpOpen(true)}
      />

      <SettingsDialog
        isOpen={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        testQuestionCount={testQuestionCount}
        onTestQuestionCountChange={setTestQuestionCount}
        questionsLength={questions.length}
        sessions={sessions}
        onCreateNewSession={createNewSession}
        onResumeSession={resumeSession}
        onDeleteSession={deleteSession}
        onReloadQuestions={reloadQuestions}
        questionCourse={questionCourse}
        onSwitchCourse={switchCourse}
      />

      <HelpDialog isOpen={isHelpOpen} onOpenChange={setIsHelpOpen} />

      <CommandPalette
        questions={questions}
        onQuestionSelect={handleQuestionSelect}
        isOpen={isCommandPaletteOpen}
        onOpenChange={setIsCommandPaletteOpen}
      />

      <Toast
        show={reloadSuccess}
        message="Questions reloaded successfully!"
        type="success"
        onHide={() => setReloadSuccess(false)}
      />
    </>
  );
}

export default App;
