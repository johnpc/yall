import type { HostEvent } from './eventsApi';

/** What guests read under the title: where, the call link, the details. */
export function EventFacts({ event }: { event: HostEvent }) {
  const { locationName, address, callLink, description } = event;
  if (!locationName && !address && !callLink && !description) return null;
  return (
    <section className="event-facts">
      {(locationName || address) && (
        <p>
          <strong>{locationName || address}</strong>
          {locationName && address && <small>{address}</small>}
        </p>
      )}
      {callLink && <p className="muted">Video call: {callLink}</p>}
      {description && <p className="event-facts-about">{description}</p>}
    </section>
  );
}
