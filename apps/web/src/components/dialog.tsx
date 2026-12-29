import { type ReactNode, type RefObject, useEffect, useId } from 'react';

interface DialogProps {
  /** Call `ref.current?.close()` to close it. `onClose` runs however it was closed. */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Opens as soon as it is rendered. The browser traps focus and gives it back afterwards. */
export function Dialog({ ref, title, onClose, children }: DialogProps) {
  const titleId = useId();
  useEffect(() => ref.current?.showModal(), [ref]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className="max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-sign bg-surface p-6 text-ink md:p-8"
    >
      <h2 id={titleId} className="sign text-3xl wrap-anywhere">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
