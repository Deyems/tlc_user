import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

export function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
  className = "",
  as = "div",
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
  /** Use "fieldset" for radio/checkbox groups so the label becomes a legend. */
  as?: "div" | "fieldset";
}) {
  const Label = as === "fieldset" ? "legend" : "label";
  const Wrapper = as;
  return (
    <Wrapper className={`min-w-0 ${className}`}>
      <Label
        {...(as === "div" ? { htmlFor: id } : {})}
        className="mb-1.5 block text-sm font-medium text-ink"
      >
        {label}
        {required ? (
          <span className="ml-0.5 text-berry-500" aria-hidden>
            *
          </span>
        ) : (
          <span className="ml-1.5 text-xs font-normal text-stone-400">Optional</span>
        )}
      </Label>
      {hint && (
        <p id={`${id}-hint`} className="-mt-0.5 mb-2 text-[13px] text-stone-500">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-[13px] font-medium text-berry-600">
          <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </Wrapper>
  );
}

export function describedBy(id: string, opts: { hint?: unknown; error?: unknown }) {
  return [opts.hint ? `${id}-hint` : null, opts.error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
}
