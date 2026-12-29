import { useRef, useState } from 'react';
import { Button } from '../../components/button';
import { Dialog } from '../../components/dialog';
import type { AdminEvent } from '../../lib/types';
import { type DeleteMode, useDeleteEvent } from './use-admin-events';

const choices: { mode: DeleteMode; title: string; text: string }[] = [
  {
    mode: 'temporary',
    title: 'Move to trash',
    text: 'Hides the event from everyone. You can restore it later.',
  },
  {
    mode: 'permanent',
    title: 'Delete permanently',
    text: 'Removes the event and its photos for good.',
  },
];

export function DeleteDialog({ event, onClose }: { event: AdminEvent; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const remove = useDeleteEvent();
  const inTrash = event.deletedAt !== null;
  const [mode, setMode] = useState<DeleteMode>(inTrash ? 'permanent' : 'temporary');
  const [understood, setUnderstood] = useState(false);
  const permanent = mode === 'permanent';

  return (
    <Dialog ref={dialog} title={`Delete “${event.title}”?`} onClose={onClose}>
      {!inTrash && (
        <fieldset className="mt-6 flex flex-col gap-3">
          <legend className="sr-only">How to delete it</legend>
          {choices.map((choice) => (
            <label
              key={choice.mode}
              className="flex gap-4 rounded-box border border-line p-4 has-checked:border-ink has-checked:ring-1 has-checked:ring-ink"
            >
              <input
                type="radio"
                name="mode"
                checked={mode === choice.mode}
                onChange={() => setMode(choice.mode)}
                className="mt-1 size-4 accent-ink"
              />
              <span>
                <span className="block font-semibold">{choice.title}</span>
                <span className="text-muted">{choice.text}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {permanent && (
        <label className="mt-5 flex items-start gap-3 font-medium">
          <input
            type="checkbox"
            checked={understood}
            onChange={(change) => setUnderstood(change.target.checked)}
            className="mt-1 size-4 accent-danger"
          />
          I understand this cannot be undone
        </label>
      )}
      {remove.error && (
        <p role="alert" className="mt-5 font-medium text-danger">
          {remove.error.message}
        </p>
      )}

      <div className="mt-8 flex flex-wrap justify-end gap-3">
        <Button onClick={() => dialog.current?.close()}>Keep event</Button>
        <Button
          look={permanent ? 'danger' : 'primary'}
          busy={remove.isPending}
          disabled={permanent && !understood}
          onClick={() =>
            remove.mutate({ id: event.id, mode }, { onSuccess: () => dialog.current?.close() })
          }
        >
          {permanent ? 'Delete permanently' : 'Move to trash'}
        </Button>
      </div>
    </Dialog>
  );
}
