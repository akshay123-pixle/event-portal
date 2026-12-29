import type { ReactNode } from 'react';

/** Empty and error states. */
export function Message({
  title,
  heading: Heading = 'h2',
  children,
  action,
}: {
  title: string;
  /** Use h1 when the message is the whole page. */
  heading?: 'h1' | 'h2';
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-5 py-24">
      <span className="h-2 w-16 bg-signal" aria-hidden />
      <Heading className="sign text-4xl">{title}</Heading>
      {children && <p className="text-lg text-muted">{children}</p>}
      {action}
    </div>
  );
}
