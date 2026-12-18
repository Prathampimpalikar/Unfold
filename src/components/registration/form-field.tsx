import type { ReactNode } from "react";

export function FormField({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-bold text-ink">
          {label}
        </label>
        {hint && !error ? (
          <span id={`${id}-hint`} className="text-right text-[0.65rem] leading-relaxed text-muted">
            {hint}
          </span>
        ) : null}
      </div>
      <div data-description={descriptionId}>{children}</div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-xs font-semibold leading-relaxed text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function describedBy(id: string, error?: string, hint?: string): string | undefined {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}
