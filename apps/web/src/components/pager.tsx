import { Button } from './button';

export function Pager({
  page,
  totalPages,
  onChange,
  labels = ['Previous', 'Next'],
  className = '',
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  labels?: [string, string];
  className?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pages" className={`flex items-center gap-5 ${className}`}>
      <Button disabled={page <= 1} onClick={() => onChange(page - 1)}>
        {labels[0]}
      </Button>
      <span>
        Page {page} of {totalPages}
      </span>
      <Button disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        {labels[1]}
      </Button>
    </nav>
  );
}
