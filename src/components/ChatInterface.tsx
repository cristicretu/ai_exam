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
import { useTextStream } from "./ui/response-stream";
import { Button } from "./ui/button";
import {
  Bot,
  HelpCircle,
  ArrowUp,
  Square,
  Trash2,
  FolderX,
  MessageSquare,
  Mic,
  MicOff,
} from "lucide-react";
import { sendChatMessage, getExplanation } from "../utils/ai";
import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition";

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
    const [generatedSuggestions, setGeneratedSuggestions] = useState<string[]>(
      []
    );
    const [isGeneratingSuggestions, setIsGeneratingSuggestions] =
      useState(false);
    const [showSuggestions, setShowSuggestions] = useState(true);

    // Speech recognition
    const {
      transcript,
      listening,
      resetTranscript,
      browserSupportsSpeechRecognition,
    } = useSpeechRecognition();

    // Generate a unique ID for the current question
    const getQuestionId = (question?: Question): string => {
      if (!question) return "no-question";

      // Create a simple hash from question text + answers
      const content =
        question.question +
        JSON.stringify(question.answers) +
        JSON.stringify(question.correct);
      let hash = 0;
      for (let i = 0; i < content.length; i++) {
        const char = content.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      return `question-${Math.abs(hash)}`;
    };

    const currentQuestionId = getQuestionId(currentQuestion);

    // Load messages from localStorage for current question
    const loadMessagesFromStorage = (questionId: string): ChatMessage[] => {
      try {
        const allChats = localStorage.getItem("quiz-chats");
        if (allChats) {
          const chatsData = JSON.parse(allChats);
          return chatsData[questionId] || [];
        }
      } catch (error) {
        console.error("Error loading messages from storage:", error);
      }
      return [];
    };

    // Save messages to localStorage for current question
    const saveMessagesToStorage = (
      questionId: string,
      messages: ChatMessage[]
    ) => {
      try {
        const allChats = localStorage.getItem("quiz-chats");
        const chatsData = allChats ? JSON.parse(allChats) : {};

        if (messages.length === 0) {
          // Remove the question's chat if no messages
          delete chatsData[questionId];
        } else {
          chatsData[questionId] = messages;
        }

        localStorage.setItem("quiz-chats", JSON.stringify(chatsData));
      } catch (error) {
        console.error("Error saving messages to storage:", error);
      }
    };

    const addMessage = (role: "user" | "assistant", content: string) => {
      messageIdRef.current += 1;
      const newMessage: ChatMessage = {
        id: `msg-${messageIdRef.current}`,
        role,
        content,
        timestamp: Date.now(),
      };
      setMessages((prev) => {
        const newMessages = [...prev, newMessage];
        saveMessagesToStorage(currentQuestionId, newMessages);
        return newMessages;
      });
      return newMessage.id;
    };

    const updateStreamingMessage = (messageId: string, content: string) => {
      setMessages((prev) => {
        const newMessages = prev.map((msg) =>
          msg.id === messageId ? { ...msg, content, isStreaming: true } : msg
        );
        saveMessagesToStorage(currentQuestionId, newMessages);
        return newMessages;
      });
    };

    const finishStreamingMessage = (messageId: string) => {
      setMessages((prev) => {
        const newMessages = prev.map((msg) =>
          msg.id === messageId ? { ...msg, isStreaming: false } : msg
        );
        saveMessagesToStorage(currentQuestionId, newMessages);
        return newMessages;
      });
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

    // Speech recognition handlers
    const handleStartListening = () => {
      if (browserSupportsSpeechRecognition) {
        resetTranscript();
        SpeechRecognition.startListening({ continuous: true });
      }
    };

    const handleStopListening = () => {
      SpeechRecognition.stopListening();
      if (transcript) {
        // Add transcript to current input value
        const newValue = inputValue
          ? inputValue + " " + transcript
          : transcript;
        setInputValue(newValue);
        resetTranscript();
      }
    };

    // Update input value when transcript changes while listening
    useEffect(() => {
      if (listening && transcript) {
        // Show live transcript in input
        const liveValue = inputValue
          ? inputValue + " " + transcript
          : transcript;
        // We'll show this visually but not update the actual inputValue until stop
      }
    }, [transcript, listening]);

    const handleClearChat = () => {
      setMessages([]);
      setInputValue("");
      setStreamingMessageId(null);
      streamingMessageRef.current = "";
      saveMessagesToStorage(currentQuestionId, []);
    };

    const handleClearAllChats = () => {
      setMessages([]);
      setInputValue("");
      setStreamingMessageId(null);
      streamingMessageRef.current = "";
      try {
        localStorage.removeItem("quiz-chats");
      } catch (error) {
        console.error("Error clearing all chats:", error);
      }
    };

    // Function to generate contextual suggestions for the current question
    const generateSuggestions = async (
      question: Question
    ): Promise<string[]> => {
      try {
        setIsGeneratingSuggestions(true);

        const prompt = `You are a helpful quiz tutor. Generate exactly 2 brief, helpful questions/prompts that a student might ask about this quiz question. Make them practical and educational.

QUIZ QUESTION: "${question.question}"

${
  question.answers && question.answers.length > 0
    ? `AVAILABLE OPTIONS:\n${question.answers
        .map((answer, index) => `${String.fromCharCode(97 + index)}) ${answer}`)
        .join("\n")}`
    : ""
}

Please generate exactly 2 short prompts (each under 10 words) that would help a student understand or approach this question. Format your response as a simple list with each prompt on a new line, no numbers or bullets:

Example format:
Can you give me a hint about this topic?
What concept should I focus on?

Your 2 prompts:`;

        let generatedText = "";
        await sendChatMessage(prompt, [], (chunk: string) => {
          generatedText += chunk;
        });

        // Parse the generated suggestions
        const suggestions = generatedText
          .split("\n")
          .map((line) => line.trim())
          .filter(
            (line) => line && !line.match(/^(your|example|format|prompts?):?$/i)
          )
          .slice(0, 2); // Take only first 2

        return suggestions.length >= 2
          ? suggestions
          : [
              "Can you give me a hint about this?",
              "Help me understand the key concept",
            ];
      } catch (error) {
        console.error("Failed to generate suggestions:", error);
        return [
          "Can you give me a hint about this?",
          "Help me understand the key concept",
        ];
      } finally {
        setIsGeneratingSuggestions(false);
      }
    };

    // Function to send a message programmatically (e.g., from explain button)
    const sendExternalMessage = async (message: string) => {
      setInputValue(message);
      addMessage("user", message);
      setIsLoading(true);
      setInputValue("");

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
          let questionContext = `You are a helpful quiz tutor. Your goal is to help students learn, not just give answers. Don't respond with hello or anything else. Just answer the question.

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
      }
    };

    // Load messages when question changes
    useEffect(() => {
      const savedMessages = loadMessagesFromStorage(currentQuestionId);
      setMessages(savedMessages);

      // Reset other states when question changes
      setInputValue("");
      setStreamingMessageId(null);
      setIsLoading(false);
      streamingMessageRef.current = "";

      // Update messageIdRef to continue from where we left off
      if (savedMessages.length > 0) {
        const lastId = savedMessages[savedMessages.length - 1].id;
        const lastIdNumber = parseInt(lastId.split("-")[1]) || 0;
        messageIdRef.current = lastIdNumber;
      } else {
        messageIdRef.current = 0;
      }

      // Generate suggestions for new questions
      const initializeChat = async () => {
        if (currentQuestion) {
          // Generate suggestions in the background (but don't auto-send)
          generateSuggestions(currentQuestion).then((suggestions) => {
            setGeneratedSuggestions(suggestions);
          });
        } else {
          setGeneratedSuggestions([]);
        }
      };

      initializeChat();
    }, [currentQuestionId, currentQuestion]);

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
      const [displayedText, setDisplayedText] = useState("");
      const [targetText, setTargetText] = useState("");
      const intervalRef = useRef<NodeJS.Timeout | null>(null);
      const indexRef = useRef(0);

      // Update target text when content changes (from API chunks)
      useEffect(() => {
        setTargetText(content);
      }, [content]);

      // Start streaming animation when message starts
      useEffect(() => {
        if (isStreaming && targetText && !intervalRef.current) {
          intervalRef.current = setInterval(() => {
            setDisplayedText((prev) => {
              const currentTarget = targetText;
              if (indexRef.current < currentTarget.length) {
                indexRef.current++;
                return currentTarget.slice(0, indexRef.current);
              }
              return prev;
            });
          }, 30);
        }
      }, [isStreaming, targetText]);

      // Clean up and finish when streaming stops
      useEffect(() => {
        if (!isStreaming && intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          setDisplayedText(targetText);
          indexRef.current = targetText.length;
        }
      }, [isStreaming, targetText]);

      // Update displayed text to keep up with target when target grows
      useEffect(() => {
        if (isStreaming && targetText.length > indexRef.current) {
          // If target text has grown beyond what we're displaying, speed up catching up
          const catchUpSpeed = Math.max(
            1,
            Math.floor((targetText.length - indexRef.current) / 10)
          );
          indexRef.current = Math.min(
            indexRef.current + catchUpSpeed,
            targetText.length
          );
          setDisplayedText(targetText.slice(0, indexRef.current));
        }
      }, [targetText, isStreaming]);

      // Cleanup on unmount
      useEffect(() => {
        return () => {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
          }
        };
      }, []);

      return (
        <Markdown className="text-left">{displayedText || content}</Markdown>
      );
    }

    const sendMessageFromPrompt = (prompt: string) => {
      sendExternalMessage(prompt);
    };

    const defaultQuestionSuggestions = [
      "Give me a hint",
      "Help me understand this concept",
      "What should I think about?",
      "Guide me through this",
      "Why is my answer wrong?",
      "What is the correct answer?",
    ];

    const suggestions = currentQuestion
      ? [...generatedSuggestions, ...defaultQuestionSuggestions]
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
            <div className="flex items-center gap-2">
              <span className="text-sm text-[var(--ios-secondary-text)]">
                Question {currentQuestionIndex + 1}
              </span>
              {messages.length > 0 && (
                <span className="text-xs px-2 py-1 rounded-full bg-[var(--ios-blue-light)] text-[var(--ios-blue)]">
                  {messages.length} msgs
                </span>
              )}
            </div>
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
        {!isLoading && showSuggestions && (
          <div className="px-4 pb-2">
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion, index) => (
                <PromptSuggestion
                  key={`suggestion-${index}`}
                  onClick={() => sendMessageFromPrompt(suggestion)}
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
            value={
              listening
                ? inputValue
                  ? inputValue + " " + transcript
                  : transcript
                : inputValue
            }
            onValueChange={handleValueChange}
            isLoading={isLoading}
            onSubmit={handleSubmit}
            className="w-full"
          >
            <PromptInputTextarea
              placeholder={
                listening
                  ? "Listening..."
                  : "Ask me anything about the question..."
              }
              className={listening ? "text-blue-600" : ""}
            />
            <PromptInputActions className="flex w-full items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <PromptInputAction tooltip="Clear this question's chat">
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
                {/* 
                <PromptInputAction tooltip="Clear all question chats">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={handleClearAllChats}
                  >
                    <FolderX className="size-4" />
                  </Button>
                </PromptInputAction> */}

                <PromptInputAction
                  tooltip={
                    showSuggestions ? "Hide suggestions" : "Show suggestions"
                  }
                >
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={() => setShowSuggestions(!showSuggestions)}
                  >
                    <MessageSquare
                      className={`size-4 ${
                        showSuggestions ? "text-blue-500" : ""
                      }`}
                    />
                  </Button>
                </PromptInputAction>
              </div>
              <div className="flex items-center gap-2">
                {browserSupportsSpeechRecognition && (
                  <PromptInputAction
                    tooltip={listening ? "Stop listening" : "Start voice input"}
                  >
                    <Button
                      variant={listening ? "destructive" : "outline"}
                      size="icon"
                      className={`h-8 w-8 rounded-full ${
                        listening ? "animate-pulse" : ""
                      }`}
                      onClick={
                        listening ? handleStopListening : handleStartListening
                      }
                      disabled={isLoading}
                    >
                      {listening ? (
                        <MicOff className="size-4" />
                      ) : (
                        <Mic className="size-4" />
                      )}
                    </Button>
                  </PromptInputAction>
                )}
                <PromptInputAction
                  tooltip={isLoading ? "Stop generation" : "Send message"}
                >
                  <Button
                    variant="default"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={handleSubmit}
                    disabled={!inputValue.trim() && !transcript.trim()}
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
