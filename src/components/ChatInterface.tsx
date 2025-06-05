import React, { useState, useEffect, useRef } from "react";
import { PromptInput } from "./ui/prompt-input";
import { Message, MessageContent, MessageAvatar } from "./ui/message";
import {
  ChatContainerRoot,
  ChatContainerContent,
  ChatContainerScrollAnchor,
} from "./ui/chat-container";
import { Button } from "./ui/button";
import { User, Bot, Send, HelpCircle } from "lucide-react";
import { getExplanation } from "../utils/ai";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

interface Question {
  question: string;
  answers: string[];
  correct: string | Record<string, string | number>;
  image?: string;
  explanation?: string;
}

interface ChatInterfaceProps {
  currentQuestion?: Question;
  currentQuestionIndex?: number;
  userAnswer?: string | string[] | Record<string, string | number>;
  isCorrect?: boolean;
}

export function ChatInterface({
  currentQuestion,
  currentQuestionIndex = 0,
  userAnswer,
  isCorrect,
}: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I'm here to help you with your quiz questions. Ask me anything about the current question or request an explanation!",
      timestamp: Date.now(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const addMessage = (role: "user" | "assistant", content: string) => {
    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      role,
      content,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, newMessage]);
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    setInputValue("");
    addMessage("user", userMessage);
    setIsLoading(true);

    try {
      let response = "";

      if (!currentQuestion) {
        response =
          "I'm here to help with your quiz questions! Please ask me anything about the current question.";
      } else {
        // Analyze the user's request
        const lowerMessage = userMessage.toLowerCase();
        const isExplanationRequest =
          lowerMessage.includes("explain") ||
          lowerMessage.includes("help") ||
          lowerMessage.includes("why");
        const isAnswerRequest =
          lowerMessage.includes("answer") ||
          lowerMessage.includes("correct") ||
          lowerMessage.includes("solution");
        const isHintRequest =
          lowerMessage.includes("hint") ||
          lowerMessage.includes("clue") ||
          lowerMessage.includes("tip");

        if (isAnswerRequest) {
          // Provide the correct answer
          const correctAnswer =
            typeof currentQuestion.correct === "object"
              ? JSON.stringify(currentQuestion.correct)
              : currentQuestion.correct;
          response = `The correct answer is: **${correctAnswer}**\n\nWould you like me to explain why this is correct?`;
        } else if (isHintRequest) {
          // Provide a hint without giving away the answer
          response = `Here's a hint for question ${
            currentQuestionIndex + 1
          }:\n\nLook carefully at the key concepts in the question. Think about what the question is really asking and consider each option systematically. Would you like me to break down the question further?`;
        } else if (isExplanationRequest) {
          // Get AI explanation for the current question
          response = await getExplanation(
            currentQuestion.question,
            typeof userAnswer === "object" && !Array.isArray(userAnswer)
              ? JSON.stringify(userAnswer)
              : Array.isArray(userAnswer)
              ? userAnswer.join(", ")
              : userAnswer?.toString() || "No answer provided",
            typeof currentQuestion.correct === "object"
              ? JSON.stringify(currentQuestion.correct)
              : currentQuestion.correct,
            currentQuestion.answers
          );
        } else {
          // General chat response
          response = `I can see you're working on question ${
            currentQuestionIndex + 1
          }. ${
            isCorrect !== undefined
              ? isCorrect
                ? "Great job! You got it right! "
                : "That's not quite right. "
              : ""
          }Feel free to ask me to:\n\n• **Explain** the question\n• Give you a **hint**\n• Show the **correct answer**\n• Help with any specific concepts!`;
        }
      }

      addMessage("assistant", response);
    } catch (error) {
      console.error("Failed to get response:", error);
      addMessage(
        "assistant",
        "Sorry, I encountered an error. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Add a message when the question changes
  useEffect(() => {
    if (currentQuestion && currentQuestionIndex > 0) {
      addMessage(
        "assistant",
        `Now working on question ${
          currentQuestionIndex + 1
        }. Feel free to ask for help!`
      );
    }
  }, [currentQuestionIndex]);

  // Add automatic explanation when answer is submitted
  useEffect(() => {
    if (isCorrect !== undefined && currentQuestion) {
      const resultMessage = isCorrect
        ? "🎉 Correct! Great job!"
        : "❌ That's not quite right.";
      addMessage(
        "assistant",
        `${resultMessage} Would you like me to explain this question?`
      );
    }
  }, [isCorrect]);

  return (
    <div className="flex flex-col h-full bg-[var(--ios-card-background)] border-l border-[var(--ios-border)]">
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--ios-border)]">
        <div className="flex items-center space-x-2">
          <Bot className="w-5 h-5 text-blue-500" />
          <h2 className="font-semibold text-[var(--ios-text)]">
            Quiz Assistant
          </h2>
        </div>
        {currentQuestion && (
          <span className="text-sm text-[var(--ios-secondary-text)]">
            Question {currentQuestionIndex + 1}
          </span>
        )}
      </div>

      {/* Chat Messages */}
      <div className="flex-1 min-h-0">
        <ChatContainerRoot className="h-full">
          <ChatContainerContent className="p-4 space-y-4">
            {messages.map((message) => (
              <Message key={message.id} className="flex items-start space-x-3">
                <MessageAvatar
                  src={message.role === "user" ? undefined : undefined}
                  fallback={message.role === "user" ? "U" : "AI"}
                  className="w-8 h-8"
                />
                <MessageContent
                  markdown={message.role === "assistant"}
                  className="flex-1 bg-[var(--ios-background)] rounded-lg p-3 text-[var(--ios-text)]"
                >
                  {message.content}
                </MessageContent>
              </Message>
            ))}
            {isLoading && (
              <Message className="flex items-start space-x-3">
                <MessageAvatar fallback="AI" className="w-8 h-8" />
                <MessageContent className="flex-1 bg-[var(--ios-background)] rounded-lg p-3">
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                    <span className="text-[var(--ios-secondary-text)]">
                      Thinking...
                    </span>
                  </div>
                </MessageContent>
              </Message>
            )}
          </ChatContainerContent>
          <ChatContainerScrollAnchor />
        </ChatContainerRoot>
      </div>

      {/* Quick Actions */}
      {currentQuestion && !isLoading && (
        <div className="px-4 pb-2">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setInputValue("Explain this question")}
              className="text-xs"
            >
              <HelpCircle className="w-3 h-3 mr-1" />
              Explain
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setInputValue("What is the correct answer?")}
              className="text-xs"
            >
              Answer
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setInputValue("Give me a hint")}
              className="text-xs"
            >
              Hint
            </Button>
          </div>
        </div>
      )}

      {/* Chat Input */}
      <div className="p-4 border-t border-[var(--ios-border)]">
        <div className="flex items-center space-x-2 p-2 bg-[var(--ios-background)] rounded-lg border border-[var(--ios-border)]">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about the question or request an explanation..."
            className="flex-1 resize-none border-0 bg-transparent focus:outline-none text-[var(--ios-text)] placeholder:text-[var(--ios-secondary-text)]"
            rows={1}
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="sm"
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
