import type { ReactNode } from 'react';

export const inputClass =
  'w-full rounded-sign border border-control bg-surface px-4 text-lg outline-offset-0 hover:border-ink aria-invalid:border-danger';

/** Links an input to its hint and error, so screen readers announce them. */
export const describeField = (id: string, error: string | undefined, hint?: boolean) => ({
  'aria-invalid': Boolean(error),
  'aria-describedby':
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});

export function FieldError({ id, children }: { id: string; children: string | undefined }) {
  if (!children) return null;
  return (
    <p id={`${id}-error`} className="text-sm font-medium text-danger">
      {children}
    </p>
  );
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      <FieldError id={id}>{error}</FieldError>
    </div>
  );
}
