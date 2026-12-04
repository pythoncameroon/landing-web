import { useEffect, useRef, useState } from "react";
import { m, useInView } from "framer-motion";
import { CalendarDays, MapPin, Ticket, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { GlowBackground } from "@/components/section/GlowBackground";
import { SectionHeader, TitleGradient } from "@/components/section/SectionHeader";
import { fetchEvents, type EventWindow, type ReckotEvent } from "@/lib/reckot";

const PAGE_SIZE = 6;

const tabs: { value: EventWindow; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
];

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; events: ReckotEvent[] };

const formatDate = (event: ReckotEvent) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: event.timezone || "Africa/Douala",
  }).format(new Date(event.start_at));

const formatPrice = (event: ReckotEvent) => {
  if (event.is_free) return "Free";
  const { min, max, currency } = event.price_range;
  const format = (value: number) => new Intl.NumberFormat("en").format(value);
  return min === max ? `${format(min)} ${currency}` : `${format(min)} – ${format(max)} ${currency}`;
};

const formatPlace = (event: ReckotEvent) => {
  if (event.event_type?.toLowerCase() === "online") return "Online";
  return [event.venue_name || event.location, event.city].filter(Boolean).join(", ") || "To be announced";
};

const EventCard = ({ event, index }: { event: ReckotEvent; index: number }) => {
  const content = (
    <Card className="h-full overflow-hidden flex flex-col group-hover:border-primary/50 transition-colors">
      <div className="relative aspect-[16/9] bg-gradient-to-br from-primary/20 to-secondary/20 overflow-hidden">
        {event.cover_image && (
          <img
            src={event.cover_image}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        )}
        {event.category && (
          <span className="absolute top-3 left-3 text-xs font-medium px-2.5 py-1 rounded-full bg-background/90 backdrop-blur">
            {event.category.name}
          </span>
        )}
      </div>
      <div className="p-5 flex flex-col gap-3 flex-1">
        <h3 className="text-lg font-semibold leading-snug flex items-start justify-between gap-2">
          {event.title}
          {event.url && (
            <ArrowUpRight className="w-5 h-5 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
          )}
        </h3>
        {event.short_description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{event.short_description}</p>
        )}
        <ul className="mt-auto pt-2 space-y-1.5 text-sm text-muted-foreground">
          <li className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-primary shrink-0" />
            <time dateTime={event.start_at}>{formatDate(event)}</time>
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary shrink-0" />
            <span className="truncate">{formatPlace(event)}</span>
          </li>
          <li className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-primary shrink-0" />
            <span>{formatPrice(event)}</span>
          </li>
        </ul>
      </div>
    </Card>
  );

  return (
    <m.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
    >
      {event.url ? (
        <a href={event.url} target="_blank" rel="noopener noreferrer" className="group block h-full">
          {content}
        </a>
      ) : (
        <div className="group h-full">{content}</div>
      )}
    </m.div>
  );
};

const EventSkeleton = () => (
  <Card className="overflow-hidden animate-pulse">
    <div className="aspect-[16/9] bg-muted" />
    <div className="p-5 space-y-3">
      <div className="h-5 w-3/4 rounded bg-muted" />
      <div className="h-4 w-full rounded bg-muted" />
      <div className="h-4 w-1/2 rounded bg-muted" />
    </div>
  </Card>
);

export const Events = () => {
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: true, amount: 0.1 });
  const [when, setWhen] = useState<EventWindow>("upcoming");
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [hasChosenTab, setHasChosenTab] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });
    fetchEvents(when, PAGE_SIZE, controller.signal)
      .then((events) => {
        if (events.length === 0 && when === "upcoming" && !hasChosenTab) {
          setWhen("past");
          return;
        }
        setState({ status: "ready", events });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(error);
          setState({ status: "error" });
        }
      });
    return () => controller.abort();
  }, [when, hasChosenTab]);

  if (state.status === "error") return null;

  return (
    <section id="events" ref={sectionRef} className="container py-24 sm:py-32 relative">
      <GlowBackground
        blobs={[
          { className: "top-20 right-1/4 w-72 h-72 bg-primary/10", blur: 90 },
          { className: "bottom-0 left-1/4 w-80 h-80 bg-secondary/10", blur: 110 },
        ]}
      />

      <SectionHeader
        isInView={isInView}
        title={
          <>
            Community <TitleGradient>Events</TitleGradient>
          </>
        }
        subtitle="Meetups, workshops and conferences organised by Python Cameroon. Grab your ticket and join us."
      />

      <div role="tablist" aria-label="Event period" className="flex justify-center gap-2 mb-10">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            role="tab"
            aria-selected={when === tab.value}
            onClick={() => {
              setHasChosenTab(true);
              setWhen(tab.value);
            }}
            className={`px-5 py-2 rounded-full text-sm font-medium border transition-colors ${
              when === tab.value
                ? "bg-primary text-primary-foreground border-primary"
                : "hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {state.status === "loading" ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <EventSkeleton key={i} />
          ))}
        </div>
      ) : state.events.length === 0 ? (
        <p className="text-center text-muted-foreground">
          {when === "upcoming"
            ? "No upcoming events right now. Check back soon!"
            : "No past events yet."}
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {state.events.map((event, index) => (
            <EventCard key={event.id} event={event} index={index} />
          ))}
        </div>
      )}
    </section>
  );
};
