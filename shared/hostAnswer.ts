/**
 * An answer the host entered for someone on their list who told them in person. It is an `Rsvp`
 * row like any other, with an id that marks it as the host's (a guest's own id is a hex hash, so
 * the two never collide) and one row per guest, so answering again replaces it. When the guest
 * later replies through their personal link, their reply carries the same name and is newer, so
 * it stands (`latestByName`).
 */
const PREFIX = 'host-';

export const hostAnswerId = (guestId: string): string => `${PREFIX}${guestId}`;

export const byHost = ({ id }: { id: string }): boolean => id.startsWith(PREFIX);
