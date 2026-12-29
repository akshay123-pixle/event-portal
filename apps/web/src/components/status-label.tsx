import { CircleCheck, Clock, Trash2 } from 'lucide-react';

const statuses = {
  published: { text: 'Published', Icon: CircleCheck, className: 'text-live' },
  unpublished: { text: 'Not published', Icon: Clock, className: 'text-ink' },
  deleted: { text: 'In trash', Icon: Trash2, className: 'text-danger' },
};

export function StatusLabel({ status }: { status: keyof typeof statuses }) {
  const { text, Icon, className } = statuses[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${className}`}
    >
      <Icon size={16} strokeWidth={2.5} aria-hidden />
      {text}
    </span>
  );
}
