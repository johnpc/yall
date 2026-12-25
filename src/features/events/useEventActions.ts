import { useNavigate } from 'react-router-dom';
import { useConfirm } from '../../lib/useConfirm';
import type { HostEvent } from './eventsApi';
import { useDeleteEvent, useUpdateEvent } from './useEvents';

/** Cancel, restore and delete for the event page. */
export function useEventActions() {
  const update = useUpdateEvent();
  const remove = useDeleteEvent();
  const ask = useConfirm();
  const navigate = useNavigate();

  const cancel = ({ id }: HostEvent) =>
    ask({
      header: 'Cancel this event?',
      message: 'The invite will say it’s canceled. Guests aren’t notified, so let them know.',
      confirm: 'Cancel event',
      onConfirm: () => update.mutate({ id, change: { canceled: true } }),
    });
  const restore = ({ id }: HostEvent) => update.mutate({ id, change: { canceled: false } });
  const destroy = (event: HostEvent) =>
    ask({
      header: `Delete ${event.title}?`,
      message: 'The invite link stops working and all replies are deleted.',
      confirm: 'Delete',
      onConfirm: () => {
        navigate('/', { replace: true });
        remove.mutate(event);
      },
    });
  return { cancel, restore, destroy };
}
