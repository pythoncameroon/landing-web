const API_BASE = "https://api.reckot.com/api/v2";
const API_KEY = "rk_pub_AwgualOdfMgETXmbLhxTuWvxJ9lH-n1RXfOv7xIS3uE";

export interface ReckotEvent {
  id: number;
  title: string;
  slug: string;
  short_description: string;
  cover_image: string | null;
  event_type: string;
  start_at: string;
  end_at: string;
  timezone: string;
  location: string;
  venue_name: string;
  city: string;
  country: string;
  is_free: boolean;
  price_range: { min: number; max: number; currency: string };
  category: { name: string; color: string } | null;
  url: string | null;
}

interface Envelope<T> {
  data: T;
}

type EventDetail = { short_url?: string | null; preview_url?: string | null };

const request = async <T>(path: string, signal?: AbortSignal): Promise<T> => {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "X-API-Key": API_KEY, Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error(`Reckot API ${response.status}`);
  const body = (await response.json()) as Envelope<T>;
  return body.data;
};

export type EventWindow = "upcoming" | "past";

export const fetchEvents = async (
  when: EventWindow,
  pageSize: number,
  signal?: AbortSignal
): Promise<ReckotEvent[]> => {
  const params = new URLSearchParams({ when, page_size: String(pageSize) });
  const events = await request<Omit<ReckotEvent, "url">[]>(`/org/events/?${params}`, signal);

  return Promise.all(
    events.map(async (event) => {
      const detail = await request<EventDetail>(`/org/events/${event.slug}/`, signal).catch(
        () => null
      );
      return { ...event, url: detail?.short_url || detail?.preview_url || null };
    })
  );
};
