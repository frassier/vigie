/** Detection types, plus "alarm": a filter only (alarm changes aren't camera events). */
export type TypeKey = "person" | "car" | "cat" | "package" | "visitor" | "motion" | "alarm";
export const TYPE_KEYS: TypeKey[] = ["person", "car", "cat", "package", "visitor", "motion", "alarm"];

export interface Thumb {
  id: number;
  kind: "still" | "poster";
  src: string;
  /** Smart-crop status (absent when smart crops are off). */
  crop?: "pending" | "crop" | "none" | "error";
}

export interface VgEvent {
  key: string;
  ts: number;
  day: string;
  time: string;
  camera: string;
  location: string;
  types: TypeKey[];
  has_clip: boolean;
  duration: number | null;
  square: boolean;
  codec: string | null;
  thumbs: Thumb[];
  thumbs_exp: number;
  flags: string[];
  trashed_at?: number;
  purge_at?: number | null;
  /** One sentence by the AI service picked in Vigie's options. */
  description?: string;
  /** A moment seen by several cameras (group.ts): its events, oldest first. Card-side only. */
  members?: VgEvent[];
  /** Every location of a moment, in order of appearance. Card-side only. */
  locations?: string[];
}

/** The alarm was armed, disarmed or triggered. */
export interface AlarmEntry {
  id: number;
  ts: number;
  day: string;
  time: string;
  state: string;
  name: string;
  who: string | null;
}

export interface ServerConfig {
  version: string;
  locations: { key: string; name: string; icon: string }[];
  types: { key: TypeKey; icon: string }[];
  cameras: string[];
  /** An alarm panel is picked in Vigie's options. */
  alarm?: boolean;
  can_delete: boolean;
  trash_problem: string | null;
  retention_days: number;
  link_ttl_s: number;
  time_zone: string;
  index: { phase: string; progress: number };
}

export interface EventsPage {
  events: VgEvent[];
  alarms?: AlarmEntry[];
  next_cursor: string | null;
  prev_cursor: string | null;
  has_more: boolean;
}

export interface Filters {
  locations: string[];
  types: TypeKey[];
  day_to?: string; // calendar jump: show events up to this day
}

export interface CardConfig {
  type: string;
  title?: string;
  locations?: string[];
  types?: TypeKey[];
  default_filters?: { locations?: string[]; types?: TypeKey[] };
  theme?: "netatmo" | "ha";
  height?: string;
  layout?: "auto" | "phone" | "split";
  page_size?: number;
  sync_url?: boolean;
  show_motion?: boolean;
  /** Show the big title (default false: calendar and trash go into the filter bar). */
  show_title?: boolean;
  /** auto: chips on two panes (there's room), two dropdowns (cameras, detections) on one column. */
  filter_style?: "auto" | "menus" | "chips";
  /** Small badge on each thumbnail: analysis waiting / cropped / nothing found (default true). */
  show_crop_status?: boolean;
  language?: "auto" | "fr" | "en";
  debug?: boolean;
}

/** The part of Home Assistant's `hass` object the card uses. */
export interface Hass {
  connection: {
    sendMessagePromise<T>(msg: Record<string, unknown>): Promise<T>;
    subscribeMessage<T>(cb: (msg: T) => void, msg: Record<string, unknown>): Promise<() => Promise<void>>;
  };
  language?: string;
  locale?: { language: string };
  config?: { time_zone: string };
  user?: { is_admin: boolean };
  themes?: { darkMode?: boolean };
  connected?: boolean;
}

export type FeedItem =
  | { kind: "day"; id: string; day: string }
  | { kind: "alarm"; id: string; al: AlarmEntry }
  | { kind: "event"; id: string; ev: VgEvent };
