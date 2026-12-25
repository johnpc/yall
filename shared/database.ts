import type { Json } from './json';
import type { RsvpStatus } from './invite';

// `type`, not `interface`: the SDK needs these to satisfy an index signature.
export type EventDetails = {
  title: string;
  host_name: string;
  description: string;
  location_name: string;
  address: string;
  starts_at: string;
  ends_at: string;
  time_zone: string;
  theme: string;
  show_guest_list: boolean;
};

export type EventRow = EventDetails & {
  id: string;
  slug: string;
  owner_id: string;
  canceled: boolean;
  created_at: string;
  updated_at: string;
};

export type RsvpRow = {
  id: string;
  event_id: string;
  name: string;
  status: RsvpStatus;
  party_size: number;
  note: string;
  created_at: string;
  updated_at: string;
};

type Table<Row, Insert, Update, Relationships extends object[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Relationships;
};

type RsvpEvent = {
  foreignKeyName: 'rsvps_event_id_fkey';
  columns: ['event_id'];
  isOneToOne: false;
  referencedRelation: 'events';
  referencedColumns: ['id'];
};

/** The Data API's shape, mirroring `migrations/`. */
export type Database = {
  public: {
    Tables: {
      events: Table<EventRow, EventDetails, Partial<EventDetails & { canceled: boolean }>>;
      rsvps: Table<RsvpRow, never, never, [RsvpEvent]>;
    };
    Views: Record<never, never>;
    Functions: {
      get_invite: { Args: { p_slug: string }; Returns: Json };
      get_my_rsvp: { Args: { p_slug: string; p_token: string }; Returns: Json };
      submit_rsvp: {
        Args: {
          p_slug: string;
          p_token: string;
          p_name: string;
          p_status: string;
          p_party_size: number;
          p_note: string;
        };
        Returns: undefined;
      };
    };
  };
};
