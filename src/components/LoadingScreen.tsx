interface LoadingScreenProps {
  containerClass: string;
}

export function LoadingScreen({ containerClass }: LoadingScreenProps) {
  return (
    <div className={`${containerClass} flex items-center justify-center p-4`}>
      <div className="w-full max-w-3xl mx-auto">
        <div className="animate-pulse text-[var(--ios-text-secondary)]">
          Loading questions...
        </div>
      </div>
    </div>
  );
}
