import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  /** Size of the spinner: sm for small inline use, md for default, lg for full-page loading */
  size?: "sm" | "md" | "lg";
  /** Additional CSS classes to apply to the spinner */
  className?: string;
  /** Accessible label for screen readers */
  ariaLabel?: string;
}

const sizeClasses = {
  sm: "h-4 w-4 border-2",
  md: "h-8 w-8 border-2",
  lg: "h-12 w-12 border-4",
};

export function LoadingSpinner({
  size = "md",
  className,
  ariaLabel = "Loading",
}: LoadingSpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
      className={cn(
        "inline-block animate-spin rounded-full border-current border-t-transparent text-primary",
        sizeClasses[size],
        className
      )}
    >
      <span className="sr-only">{ariaLabel}</span>
    </div>
  );
}
