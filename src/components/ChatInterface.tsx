import React, { useState, useEffect, useRef } from "react";
import {
  PromptInput,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea,
} from "./ui/prompt-input";
import { PromptSuggestion } from "./ui/prompt-suggestion";
import { Message, MessageContent, MessageAvatar } from "./ui/message";
import { ChatContainerRoot, ChatContainerContent } from "./ui/chat-container";
import { Markdown } from "./ui/markdown";
import { Button } from "./ui/button";
import { Bot, HelpCircle, ArrowUp, Square } from "lucide-react";
import { sendChatMessage, getExplanation } from "../utils/ai";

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
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const streamingMessageRef = useRef<string>("");
  const messageIdRef = useRef(0);

  const addMessage = (role: "user" | "assistant", content: string) => {
    messageIdRef.current += 1;
    const newMessage: ChatMessage = {
      id: `msg-${messageIdRef.current}`,
      role,
      content,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, newMessage]);
    return newMessage.id;
  };

  const updateStreamingMessage = (messageId: string, content: string) => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === messageId ? { ...msg, content } : msg))
    );
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    setInputValue("");
    addMessage("user", userMessage);
    setIsLoading(true);

    try {
      // Create an initial empty assistant message for streaming
      const assistantMessageId = addMessage("assistant", "");
      streamingMessageRef.current = "";

      // Check if this is a specific quiz-related request
      const lowerMessage = userMessage.toLowerCase();
      const isExplanationRequest =
        currentQuestion &&
        (lowerMessage.includes("explain") ||
          lowerMessage.includes("help") ||
          lowerMessage.includes("why"));

      let response = "";

      if (isExplanationRequest && currentQuestion) {
        // Use the dedicated explanation function for quiz-specific requests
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

        // Update the message with the complete explanation
        updateStreamingMessage(assistantMessageId, response);
      } else {
        // Use streaming chat for general conversation
        const chatHistory = messages
          .filter((msg) => msg.id !== assistantMessageId)
          .map((msg) => ({ role: msg.role, content: msg.content }));

        // Add context about current question if available
        let contextualMessage = userMessage;
        if (currentQuestion) {
          contextualMessage = `Context: I'm working on quiz question ${
            currentQuestionIndex + 1
          }: "${currentQuestion.question}"\n\nUser message: ${userMessage}`;
        }

        await sendChatMessage(
          contextualMessage,
          chatHistory,
          (chunk: string) => {
            streamingMessageRef.current += chunk;
            updateStreamingMessage(
              assistantMessageId,
              streamingMessageRef.current
            );
          }
        );
      }
    } catch (error) {
      console.error("Failed to get response:", error);
      addMessage(
        "assistant",
        "Sorry, I encountered an error. Please try again."
      );
    } finally {
      setIsLoading(false);
      streamingMessageRef.current = "";
    }
  };

  const handleValueChange = (value: string) => {
    setInputValue(value);
  };

  const handleSubmit = () => {
    handleSendMessage();
  };

  // Removed automatic messages - keeping chat clean and user-initiated

  const suggestions = currentQuestion
    ? [
        "Explain this question",
        "What is the correct answer?",
        "Give me a hint",
        "Why is my answer wrong?",
        "Help me understand this concept",
      ]
    : [
        "How can you help me?",
        "What can I ask you?",
        "Tell me about quiz strategies",
      ];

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
            {messages.map((message) => {
              const isAssistant = message.role === "assistant";

              return (
                <Message
                  key={message.id}
                  className={
                    message.role === "user" ? "justify-end" : "justify-start"
                  }
                >
                  {isAssistant && (
                    <MessageAvatar
                      src="/avatars/ai.png"
                      alt="AI Assistant"
                      fallback="AI"
                    />
                  )}
                  <div className="max-w-[85%] flex-1 sm:max-w-[75%]">
                    {isAssistant ? (
                      <div className="bg-secondary text-foreground prose rounded-lg p-3">
                        <Markdown>{message.content}</Markdown>
                      </div>
                    ) : (
                      <MessageContent className="bg-primary text-primary-foreground">
                        {message.content}
                      </MessageContent>
                    )}
                  </div>
                </Message>
              );
            })}
          </ChatContainerContent>
        </ChatContainerRoot>
      </div>

      {/* Prompt Suggestions */}
      {!isLoading && (
        <div className="px-4 pb-2">
          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion, index) => (
              <PromptSuggestion
                key={index}
                onClick={() => setInputValue(suggestion)}
              >
                {suggestion}
              </PromptSuggestion>
            ))}
          </div>
        </div>
      )}

      {/* Chat Input */}
      <div className="p-4 border-t border-[var(--ios-border)]">
        <PromptInput
          value={inputValue}
          onValueChange={handleValueChange}
          isLoading={isLoading}
          onSubmit={handleSubmit}
          className="w-full"
        >
          <PromptInputTextarea placeholder="Ask me anything about the question..." />
          <PromptInputActions className="justify-end pt-2">
            <PromptInputAction
              tooltip={isLoading ? "Stop generation" : "Send message"}
            >
              <Button
                variant="default"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={handleSubmit}
                disabled={!inputValue.trim()}
              >
                {isLoading ? (
                  <Square className="size-5 fill-current" />
                ) : (
                  <ArrowUp className="size-5" />
                )}
              </Button>
            </PromptInputAction>
          </PromptInputActions>
        </PromptInput>
      </div>
    </div>
  );
}
