import { eventPhase, isOpen } from '../../../shared/phase';
import type { HostEvent } from '../events/eventsApi';
import { GuestFilter } from './GuestFilter';
import { PersonRow } from './PersonRow';
import { useGuestRows } from './useGuestRows';
import { useWide } from '../../lib/useWide';
import './GuestList.css';

/** Everyone invited or answering, best news first. Folded on the phone; open on a wide screen. */
export function GuestList({ event }: { event: HostEvent }) {
  const { rows, shown, filter, setFilter } = useGuestRows(event);
  const open = isOpen(eventPhase(event, new Date()));
  const wide = useWide();
  if (!rows.length) return null;
  return (
    <details className="guest-list" open={wide}>
      <summary>
        <h2>Guest list</h2>
        <span className="muted">
          {rows.length} {rows.length === 1 ? 'person' : 'people'} invited
        </span>
      </summary>
      <GuestFilter rows={rows} value={filter} onChange={setFilter} />
      {shown.length ? (
        <ul>
          {shown.map((row) => (
            <PersonRow key={row.key} event={event} row={row} open={open} />
          ))}
        </ul>
      ) : (
        <p className="muted">No one here.</p>
      )}
    </details>
  );
}
