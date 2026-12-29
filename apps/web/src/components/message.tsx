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
    <div className="mx-auto flex max-w-2xl flex-col items-start gap-5 px-5 py-24 md:py-32">
      <Heading className="display text-6xl">{title}</Heading>
      {children && <p className="text-lg text-muted">{children}</p>}
      {action}
    </div>
  );
}
