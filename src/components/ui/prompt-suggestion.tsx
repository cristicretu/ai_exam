import { cn } from "../../lib/utils";
import { Button } from "./button";

interface PromptSuggestionProps
  extends React.HTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export function PromptSuggestion({
  children,
  className,
  onClick,
  ...props
}: PromptSuggestionProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={cn(
        "h-auto whitespace-nowrap rounded-full border-border px-3 py-1.5 text-sm font-normal text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        className
      )}
      onClick={onClick}
      {...props}
    >
      {children}
    </Button>
  );
}
