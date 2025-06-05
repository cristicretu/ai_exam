import { useState, useCallback, useRef } from "react";

interface UseTextStreamOptions {
  textStream: string;
  mode?: "instant" | "fade" | "typewriter";
  speed?: number;
}

export function useTextStream({
  textStream,
  mode = "typewriter",
  speed = 30,
}: UseTextStreamOptions) {
  const [displayedText, setDisplayedText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const indexRef = useRef(0);

  const startStreaming = useCallback(() => {
    if (isStreaming) return;

    setIsStreaming(true);
    setDisplayedText("");
    indexRef.current = 0;

    if (mode === "instant") {
      setDisplayedText(textStream);
      setIsStreaming(false);
      return;
    }

    intervalRef.current = setInterval(() => {
      if (indexRef.current < textStream.length) {
        setDisplayedText(textStream.slice(0, indexRef.current + 1));
        indexRef.current++;
      } else {
        clearInterval(intervalRef.current!);
        setIsStreaming(false);
      }
    }, speed);
  }, [textStream, mode, speed, isStreaming]);

  const stopStreaming = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsStreaming(false);
    setDisplayedText(textStream);
  }, [textStream]);

  const resetStream = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setDisplayedText("");
    setIsStreaming(false);
    indexRef.current = 0;
  }, []);

  return {
    displayedText,
    isStreaming,
    startStreaming,
    stopStreaming,
    resetStream,
  };
}
