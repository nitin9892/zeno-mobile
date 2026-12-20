import * as React from "react";
import { cn } from "./utils";

export interface FieldProps {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label ? (
        <label
          htmlFor={htmlFor}
          className="text-xs font-medium tracking-wide text-[var(--text-secondary)]"
        >
          {label}
          {required ? <span className="ml-1 text-[var(--accent-signal)]">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-xs text-[#dc2626]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }
>(function Input({ className, hasError, ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        "h-11 w-full rounded-lg border bg-[var(--surface-card)] px-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent-champagne)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 min-h-[44px] sm:h-10 sm:text-sm sm:min-h-[40px]",
        hasError ? "border-[#dc2626]" : "border-[var(--border-default)]",
        className
      )}
      {...props}
    />
  );
});

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }
>(function Textarea({ className, hasError, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        "min-h-[96px] w-full rounded-lg border bg-[var(--surface-card)] px-3 py-2.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent-champagne)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:py-2 sm:text-sm",
        hasError ? "border-[#dc2626]" : "border-[var(--border-default)]",
        className
      )}
      {...props}
    />
  );
});

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(function Select({ className, hasError, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        "h-11 w-full rounded-lg border bg-[var(--surface-card)] px-3 text-base text-[var(--text-primary)] transition-colors focus:border-[var(--accent-champagne)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 min-h-[44px] sm:h-10 sm:text-sm sm:min-h-[40px]",
        hasError ? "border-[#dc2626]" : "border-[var(--border-default)]",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});
