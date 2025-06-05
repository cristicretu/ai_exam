import { useEffect, useState } from "react";

interface ToastProps {
  show: boolean;
  message: string;
  type?: "success" | "error" | "info";
  onHide: () => void;
  duration?: number;
}

export function Toast({
  show,
  message,
  type = "success",
  onHide,
  duration = 3000,
}: ToastProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (show) {
      setIsVisible(true);
      setIsExiting(false);
      // Small delay to trigger enter animation
      setTimeout(() => {
        setIsVisible(true);
      }, 10);

      const timer = setTimeout(() => {
        handleExit();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [show, duration]);

  const handleExit = () => {
    setIsExiting(true);
    // Wait for exit animation to complete before hiding
    setTimeout(() => {
      setIsVisible(false);
      onHide();
    }, 300);
  };

  if (!show && !isVisible) return null;

  const getTypeStyles = () => {
    switch (type) {
      case "success":
        return "bg-[var(--ios-green-light)] border-[var(--ios-green)] text-[var(--ios-green)]";
      case "error":
        return "bg-[var(--ios-red-light)] border-[var(--ios-red)] text-[var(--ios-red)]";
      case "info":
        return "bg-[var(--ios-blue-light)] border-[var(--ios-blue)] text-[var(--ios-blue)]";
      default:
        return "bg-[var(--ios-green-light)] border-[var(--ios-green)] text-[var(--ios-green)]";
    }
  };

  const getIcon = () => {
    switch (type) {
      case "success":
        return (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 12l2 2 4-4" />
            <circle cx="12" cy="12" r="10" />
          </svg>
        );
      case "error":
        return (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        );
      case "info":
        return (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`
        fixed top-6 left-1/2 transform -translate-x-1/2 z-50 
        transition-all duration-300 ease-out
        ${
          isVisible && !isExiting
            ? "translate-y-0 scale-100"
            : "-translate-y-2 scale-95"
        }
      `}
    >
      <div
        className={`
          px-4 py-3 rounded-[14px] border shadow-lg backdrop-blur-sm
          flex items-center gap-3 max-w-sm transition-all duration-200
          ${isVisible && !isExiting ? "opacity-100" : "opacity-0"}
          ${getTypeStyles()}
        `}
      >
        {getIcon()}
        <span className="font-medium text-[15px]">{message}</span>
        <button
          onClick={handleExit}
          className="ml-2 opacity-70 hover:opacity-100 transition-opacity duration-150"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
