import type { ButtonHTMLAttributes } from 'react';

const looks = {
  signal: 'bg-signal text-on-signal hover:bg-[#f2b800]',
  plain: 'border border-line bg-surface text-ink hover:border-ink',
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
      className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-sign px-5 font-semibold disabled:opacity-60 ${looks[look]} ${className}`}
    >
      {children}
    </button>
  );
}
