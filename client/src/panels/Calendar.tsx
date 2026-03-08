import React, { useState, useMemo } from "react";
import { useCalendar } from "../hooks/useCalendar";
import LoadingSkeleton from "../components/LoadingSkeleton";
import OfflineBanner from "../components/OfflineBanner";
import { CalendarEvent } from "@jessica-interface/gen-shared";

const typeIndicators: Record<string, { icon: string; color: string }> = {
  "MPOW High Day": { icon: "\uD83D\uDD25", color: "var(--event-mpow)" },
  Business: { icon: "\u25CF", color: "var(--event-business)" },
  Dev: { icon: "\u25CF", color: "var(--event-dev)" },
  Nexus: { icon: "\u25CF", color: "var(--event-nexus)" },
  Personal: { icon: "\u25CF", color: "var(--event-personal)" },
  Medical: { icon: "\u271A", color: "var(--event-medical)" },
};

function formatTime(iso: string): string {
  if (!iso || iso.length <= 10) return "";
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function formatDayHeader(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isToday = d.getTime() === today.getTime();
  return `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}${isToday ? " (Today)" : ""}`;
}

const EventRow: React.FC<{ event: CalendarEvent }> = ({ event }) => {
  const [expanded, setExpanded] = useState(false);
  const indicator = typeIndicators[event.type] || { icon: "\u25CF", color: "var(--text-muted)" };

  return (
    <div
      onClick={() => (event.description || event.location) && setExpanded(!expanded)}
      style={{ ...eventStyle, cursor: event.description || event.location ? "pointer" : "default" }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-sm)" }}>
        <span style={{ color: indicator.color, fontSize: "16px", flexShrink: 0 }}>{indicator.icon}</span>
        <span style={{ fontWeight: 700, flex: 1 }}>{event.title}</span>
        <span style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", flexShrink: 0 }}>
          {event.allDay ? "All Day" : formatTime(event.startDate)}
        </span>
      </div>
      {expanded && (
        <div style={{ marginTop: "var(--space-sm)", paddingLeft: "calc(16px + var(--space-sm))" }}>
          {event.description && <p style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", marginBottom: "var(--space-xs)" }}>{event.description}</p>}
          {event.location && <p style={{ fontSize: "var(--font-size-sm)", color: "var(--text-muted)" }}>Location: {event.location}</p>}
        </div>
      )}
    </div>
  );
};

const Calendar: React.FC = () => {
  const { events, loading, error } = useCalendar();

  const dayGroups = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days: { date: string; events: CalendarEvent[]; isMpowHighDay: boolean }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      const dayEvents = events.filter((e) => dayKey(e.startDate) === key);
      days.push({
        date: key,
        events: dayEvents,
        isMpowHighDay: dayEvents.some((e) => e.type === "MPOW High Day"),
      });
    }
    return days;
  }, [events]);

  return (
    <div style={panelStyle}>
      <h2 style={titleStyle}>Calendar</h2>
      {error?.cachedData && <OfflineBanner timestamp={error.cacheTimestamp} />}
      {loading && events.length === 0 ? (
        <LoadingSkeleton lines={7} height="3rem" />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
          {dayGroups.map((day) => (
            <div key={day.date}>
              <div style={{
                ...dayHeaderStyle,
                ...(day.isMpowHighDay ? mpowHeaderStyle : {}),
              }}>
                {day.isMpowHighDay && <span style={{ marginRight: "var(--space-xs)" }}>{"\uD83D\uDD25"}</span>}
                {formatDayHeader(day.date)}
              </div>
              {day.events.length === 0 ? (
                <div style={{ padding: "var(--space-sm) var(--space-md)", color: "var(--text-muted)", fontStyle: "italic" }}>Clear</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  {day.events.map((e) => <EventRow key={e.notionPageId} event={e} />)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const panelStyle: React.CSSProperties = { flex: 1, overflowY: "auto", padding: "var(--space-md)" };
const titleStyle: React.CSSProperties = { fontSize: "var(--font-size-xl)", fontWeight: 700, marginBottom: "var(--space-md)" };

const dayHeaderStyle: React.CSSProperties = {
  fontWeight: 700, fontSize: "var(--font-size-base)", padding: "var(--space-sm) var(--space-md)",
  background: "var(--bg-tertiary)", borderRadius: "var(--radius)", marginBottom: "2px",
};

const mpowHeaderStyle: React.CSSProperties = {
  background: "rgba(212, 160, 23, 0.15)", color: "var(--layer-mpow)",
};

const eventStyle: React.CSSProperties = {
  padding: "var(--space-sm) var(--space-md)", background: "var(--bg-surface)",
  borderRadius: "var(--radius)", border: "1px solid var(--border-subtle)",
};

export default Calendar;
