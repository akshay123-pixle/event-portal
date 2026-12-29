import { useRef } from 'react';
import { Button } from '../../components/button';
import { Dialog } from '../../components/dialog';
import type { PortalEvent } from '../../lib/types';
import { useDeleteOwnEvent } from './use-events';

interface DeleteOwnDialogProps {
  event: Pick<PortalEvent, 'id' | 'title'>;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteOwnDialog({ event, onClose, onDeleted }: DeleteOwnDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const remove = useDeleteOwnEvent();
  const confirm = () =>
    remove.mutate(event.id, {
      onSuccess: () => {
        dialog.current?.close();
        onDeleted?.();
      },
    });

  return (
    <Dialog ref={dialog} title={`Delete “${event.title}”?`} onClose={onClose}>
      <p className="mt-4 text-lg text-muted">
        Nobody will see this event any more. Only an admin can bring it back.
      </p>
      {remove.error && (
        <p role="alert" className="mt-5 font-medium text-danger">
          {remove.error.message}
        </p>
      )}
      <div className="mt-8 flex flex-wrap justify-end gap-3">
        <Button onClick={() => dialog.current?.close()}>Keep event</Button>
        <Button look="danger" busy={remove.isPending} onClick={confirm}>
          Delete event
        </Button>
      </div>
    </Dialog>
  );
}
