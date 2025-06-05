import React, {
  useState,
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
} from "react";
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
import { Bot, HelpCircle, ArrowUp, Square, Trash2 } from "lucide-react";
import { sendChatMessage, getExplanation } from "../utils/ai";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  isStreaming?: boolean;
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

export interface ChatInterfaceRef {
  sendMessage: (message: string) => Promise<void>;
}

export const ChatInterface = forwardRef<ChatInterfaceRef, ChatInterfaceProps>(
  (
    { currentQuestion, currentQuestionIndex = 0, userAnswer, isCorrect },
    ref
  ) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const streamingMessageRef = useRef<string>("");
    const messageIdRef = useRef(0);
    const [streamingMessageId, setStreamingMessageId] = useState<string | null>(
      null
    );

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
        prev.map((msg) =>
          msg.id === messageId ? { ...msg, content, isStreaming: true } : msg
        )
      );
    };

    const finishStreamingMessage = (messageId: string) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId ? { ...msg, isStreaming: false } : msg
        )
      );
      setStreamingMessageId(null);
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
        setStreamingMessageId(assistantMessageId);
        streamingMessageRef.current = "";

        // Always use streaming chat for all messages
        const chatHistory = messages
          .filter((msg) => msg.id !== assistantMessageId)
          .map((msg) => ({ role: msg.role, content: msg.content }));

        // Add context about current question if available
        let contextualMessage = userMessage;
        if (currentQuestion) {
          // Analyze user intent to determine how much to reveal
          const lowerMessage = userMessage.toLowerCase();
          const wantsAnswer =
            lowerMessage.includes("correct answer") ||
            lowerMessage.includes("what is the answer") ||
            lowerMessage.includes("show me the answer") ||
            lowerMessage.includes("tell me the answer");

          const wantsExplanation =
            lowerMessage.includes("why") ||
            lowerMessage.includes("explain why") ||
            lowerMessage.includes("why is") ||
            lowerMessage.includes("why am i wrong") ||
            lowerMessage.includes("why is my answer wrong");

          // Build educational prompt
          let questionContext = `You are a helpful quiz tutor. Your goal is to help students learn, not just give answers.

TEACHING GUIDELINES:
- Guide students to discover answers themselves through hints and explanations
- Only reveal the correct answer when explicitly asked for it
- If asked "why is my answer wrong" or similar, you may reveal the correct answer as part of the explanation
- Focus on teaching concepts and reasoning rather than just providing answers
- Use Socratic method - ask leading questions to guide thinking

QUIZ CONTEXT:
Question ${currentQuestionIndex + 1}: "${currentQuestion.question}"`;

          // Add available options
          if (currentQuestion.answers && currentQuestion.answers.length > 0) {
            const options = currentQuestion.answers
              .map(
                (answer, index) =>
                  `${String.fromCharCode(97 + index)}) ${answer}`
              )
              .join("\n");
            questionContext += `\nAvailable options:\n${options}`;
          }

          // Add user's answer context if available
          if (userAnswer) {
            const answerText =
              typeof userAnswer === "object" && !Array.isArray(userAnswer)
                ? JSON.stringify(userAnswer)
                : Array.isArray(userAnswer)
                ? userAnswer.join(", ")
                : userAnswer?.toString();
            questionContext += `\nStudent's answer: ${answerText}`;
          }

          // Only include correct answer if explicitly requested or for wrong answer explanations
          if ((wantsAnswer || wantsExplanation) && currentQuestion.correct) {
            const correctText =
              typeof currentQuestion.correct === "object"
                ? JSON.stringify(currentQuestion.correct)
                : currentQuestion.correct;
            questionContext += `\nCorrect answer: ${correctText}`;
          }

          contextualMessage = `${questionContext}\n\nStudent's request: ${userMessage}`;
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

        finishStreamingMessage(assistantMessageId);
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

    const handleClearChat = () => {
      setMessages([]);
      setInputValue("");
      setStreamingMessageId(null);
      streamingMessageRef.current = "";
    };

    // Function to send a message programmatically (e.g., from explain button)
    const sendExternalMessage = async (message: string) => {
      setInputValue(message);
      addMessage("user", message);
      setIsLoading(true);

      try {
        // Create an initial empty assistant message for streaming
        const assistantMessageId = addMessage("assistant", "");
        setStreamingMessageId(assistantMessageId);
        streamingMessageRef.current = "";

        // Always use streaming chat for all messages
        const chatHistory = messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        }));

        // Add context about current question if available
        let contextualMessage = message;
        if (currentQuestion) {
          // Analyze user intent to determine how much to reveal
          const lowerMessage = message.toLowerCase();
          const wantsAnswer =
            lowerMessage.includes("correct answer") ||
            lowerMessage.includes("what is the answer") ||
            lowerMessage.includes("show me the answer") ||
            lowerMessage.includes("tell me the answer");

          const wantsExplanation =
            lowerMessage.includes("why") ||
            lowerMessage.includes("explain why") ||
            lowerMessage.includes("why is") ||
            lowerMessage.includes("why am i wrong") ||
            lowerMessage.includes("why is my answer wrong");

          // Build educational prompt
          let questionContext = `You are a helpful quiz tutor. Your goal is to help students learn, not just give answers.

TEACHING GUIDELINES:
- Guide students to discover answers themselves through hints and explanations
- Only reveal the correct answer when explicitly asked for it
- If asked "why is my answer wrong" or similar, you may reveal the correct answer as part of the explanation
- Focus on teaching concepts and reasoning rather than just providing answers
- Use Socratic method - ask leading questions to guide thinking

QUIZ CONTEXT:
Question ${currentQuestionIndex + 1}: "${currentQuestion.question}"`;

          // Add available options
          if (currentQuestion.answers && currentQuestion.answers.length > 0) {
            const options = currentQuestion.answers
              .map(
                (answer, index) =>
                  `${String.fromCharCode(97 + index)}) ${answer}`
              )
              .join("\n");
            questionContext += `\nAvailable options:\n${options}`;
          }

          // Add user's answer context if available
          if (userAnswer) {
            const answerText =
              typeof userAnswer === "object" && !Array.isArray(userAnswer)
                ? JSON.stringify(userAnswer)
                : Array.isArray(userAnswer)
                ? userAnswer.join(", ")
                : userAnswer?.toString();
            questionContext += `\nStudent's answer: ${answerText}`;
          }

          // Only include correct answer if explicitly requested or for wrong answer explanations
          if ((wantsAnswer || wantsExplanation) && currentQuestion.correct) {
            const correctText =
              typeof currentQuestion.correct === "object"
                ? JSON.stringify(currentQuestion.correct)
                : currentQuestion.correct;
            questionContext += `\nCorrect answer: ${correctText}`;
          }

          contextualMessage = `${questionContext}\n\nStudent's request: ${message}`;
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

        finishStreamingMessage(assistantMessageId);
      } catch (error) {
        console.error("Failed to get response:", error);
        addMessage(
          "assistant",
          "Sorry, I encountered an error. Please try again."
        );
      } finally {
        setIsLoading(false);
        streamingMessageRef.current = "";
        setInputValue(""); // Clear the input after sending
      }
    };

    // Expose the sendExternalMessage function to parent component via ref
    useImperativeHandle(ref, () => ({
      sendMessage: sendExternalMessage,
    }));

    // Removed automatic messages - keeping chat clean and user-initiated

    // Component for streaming message display
    function StreamingMessage({
      content,
      isStreaming,
    }: {
      content: string;
      isStreaming: boolean;
    }) {
      // For streaming messages, just show the content directly as it builds up
      // The streaming effect comes from the real-time API updates
      return <Markdown className="text-left">{content}</Markdown>;
    }

    const suggestions = currentQuestion
      ? [
          "Give me a hint",
          "Help me understand this concept",
          "What should I think about?",
          "Guide me through this",
          "Why is my answer wrong?",
          "What is the correct answer?",
        ]
      : [
          "How can you help me learn?",
          "What teaching approach do you use?",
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
                          {message.isStreaming ? (
                            <StreamingMessage
                              content={message.content}
                              isStreaming={message.isStreaming}
                            />
                          ) : (
                            <Markdown className="text-left">
                              {message.content}
                            </Markdown>
                          )}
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
            <PromptInputActions className="flex w-full items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <PromptInputAction tooltip="Clear chat">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={handleClearChat}
                    disabled={messages.length === 0}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </PromptInputAction>
              </div>
              <div className="flex items-center gap-2">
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
              </div>
            </PromptInputActions>
          </PromptInput>
        </div>
      </div>
    );
  }
);
