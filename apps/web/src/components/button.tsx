import type { ButtonHTMLAttributes } from 'react';

const looks = {
  primary: 'bg-ink text-bg hover:opacity-85',
  plain: 'border border-control text-ink hover:border-ink hover:bg-surface',
  /** On a photo or on a colour taken from one. */
  onPhoto: 'border border-white/50 text-white hover:border-white hover:bg-white hover:text-black',
  danger: 'bg-danger text-on-danger hover:opacity-90',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: keyof typeof looks;
  busy?: boolean;
}

export function Button({ look = 'plain', busy, className = '', children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      disabled={busy || props.disabled}
      aria-busy={busy}
      className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-semibold disabled:opacity-60 ${looks[look]} ${className}`}
    >
      {children}
    </button>
  );
}
