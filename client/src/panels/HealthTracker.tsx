import React, { useState } from "react";
import { useHealthLog } from "../hooks/useHealthLog";
import LoadingSkeleton from "../components/LoadingSkeleton";
import { showToast } from "../components/Toast";
import { HealthEntry } from "@jessica-interface/gen-shared";

function healthColor(val: number): string {
  if (val <= 3) return "var(--health-low)";
  if (val <= 6) return "var(--health-mid)";
  return "var(--health-high)";
}

function shortDate(iso: string): string {
  const d = new Date(iso);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return `${days[d.getDay()]} ${d.getMonth() + 1}/${d.getDate()}`;
}

const SliderField: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
  <div style={{ marginBottom: "var(--space-md)" }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "var(--space-xs)" }}>
      <label style={{ fontWeight: 600, fontSize: "var(--font-size-base)" }}>{label} *</label>
      <span style={{ fontWeight: 700, fontSize: "var(--font-size-lg)", color: healthColor(value) }}>{value}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ width: "100%", accentColor: "var(--btn-primary)", minHeight: "var(--touch-target)" }}
    />
  </div>
);

const HealthLogForm: React.FC<{
  onSubmit: (m: number, e: number, sh: number, sq: number, n: string) => Promise<void>;
  submitting: boolean;
}> = ({ onSubmit, submitting }) => {
  const [mood, setMood] = useState(5);
  const [energy, setEnergy] = useState(5);
  const [sleepHours, setSleepHours] = useState(7);
  const [sleepQuality, setSleepQuality] = useState(5);
  const [notes, setNotes] = useState("");

  const handleSubmit = async () => {
    await onSubmit(mood, energy, sleepHours, sleepQuality, notes);
    setNotes("");
  };

  return (
    <div style={formStyle}>
      <SliderField label="Mood" value={mood} min={1} max={10} step={1} onChange={setMood} />
      <SliderField label="Energy" value={energy} min={1} max={10} step={1} onChange={setEnergy} />
      <SliderField label="Sleep Hours" value={sleepHours} min={0} max={16} step={0.5} onChange={setSleepHours} />
      <SliderField label="Sleep Quality" value={sleepQuality} min={1} max={10} step={1} onChange={setSleepQuality} />
      <div style={{ marginBottom: "var(--space-md)" }}>
        <label style={{ fontWeight: 600, fontSize: "var(--font-size-base)", display: "block", marginBottom: "var(--space-xs)" }}>Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value.slice(0, 500))}
          maxLength={500}
          placeholder="Optional — how are you feeling?"
          rows={3}
          style={textareaStyle}
        />
        <div style={{ fontSize: "var(--font-size-sm)", color: "var(--text-muted)", textAlign: "right" }}>{notes.length}/500</div>
      </div>
      <button onClick={handleSubmit} disabled={submitting} style={submitBtnStyle}>
        {submitting ? "Logging..." : "LOG IT"}
      </button>
    </div>
  );
};

const HistoryRow: React.FC<{ entry: HealthEntry }> = ({ entry }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <tr onClick={() => entry.notes && setExpanded(!expanded)} style={{ cursor: entry.notes ? "pointer" : "default" }}>
      <td style={cellStyle}>{shortDate(entry.loggedAt)}</td>
      <td style={{ ...cellStyle, color: healthColor(entry.mood), fontWeight: 700 }}>{entry.mood}</td>
      <td style={{ ...cellStyle, color: healthColor(entry.energy), fontWeight: 700 }}>{entry.energy}</td>
      <td style={cellStyle}>{entry.sleepHours}h / {entry.sleepQuality}</td>
      <td style={cellStyle}>
        {expanded ? entry.notes : (entry.notes || "").slice(0, 40)}
        {!expanded && (entry.notes || "").length > 40 ? "..." : ""}
        {entry.syncStatus === "pending" && <span style={{ color: "var(--status-hold)", marginLeft: 4 }}> (sync pending)</span>}
      </td>
    </tr>
  );
};

const HealthTracker: React.FC = () => {
  const { entries, loading, error, submitting, logEntry } = useHealthLog();

  const handleSubmit = async (mood: number, energy: number, sleepHours: number, sleepQuality: number, notes: string) => {
    const err = await logEntry(mood, energy, sleepHours, sleepQuality, notes);
    if (err) {
      showToast(err.errorMessage || "Failed to log.", "error");
    } else {
      showToast("Logged. Stay strong, Captain.", "success");
    }
  };

  if (error?.errorCode === "AUTH_FAILED") {
    return (
      <div style={panelStyle}>
        <h2 style={titleStyle}>Health Tracker</h2>
        <div style={{ padding: "var(--space-xl)", textAlign: "center", color: "var(--text-secondary)" }}>
          You don't have access to the Health Tracker.
        </div>
      </div>
    );
  }

  return (
    <div style={panelStyle}>
      <h2 style={titleStyle}>Health Tracker</h2>
      <HealthLogForm onSubmit={handleSubmit} submitting={submitting} />
      <h3 style={{ fontWeight: 700, margin: "var(--space-lg) 0 var(--space-sm)" }}>Last 7 Days</h3>
      {loading ? (
        <LoadingSkeleton lines={5} height="1.4rem" />
      ) : entries.length === 0 ? (
        <div style={{ color: "var(--text-muted)", padding: "var(--space-md)" }}>No entries yet. Log your first day above.</div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Mood</th>
                <th style={thStyle}>Energy</th>
                <th style={thStyle}>Sleep</th>
                <th style={thStyle}>Notes</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => <HistoryRow key={e.id} entry={e} />)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const panelStyle: React.CSSProperties = { flex: 1, overflowY: "auto", padding: "var(--space-md)" };
const titleStyle: React.CSSProperties = { fontSize: "var(--font-size-xl)", fontWeight: 700, marginBottom: "var(--space-md)" };
const formStyle: React.CSSProperties = { background: "var(--bg-surface)", borderRadius: "var(--radius-lg)", padding: "var(--space-md)", border: "1px solid var(--border-subtle)" };
const textareaStyle: React.CSSProperties = {
  width: "100%", background: "var(--input-bg)", border: "1px solid var(--input-border)", borderRadius: "var(--radius)",
  color: "var(--text-primary)", padding: "var(--space-sm)", fontFamily: "var(--font-family)", fontSize: "var(--font-size-base)",
  resize: "vertical",
};
const submitBtnStyle: React.CSSProperties = {
  width: "100%", padding: "var(--space-md)", background: "var(--btn-primary)", color: "var(--btn-primary-text)",
  border: "none", borderRadius: "var(--radius)", fontSize: "var(--font-size-lg)", fontWeight: 700, cursor: "pointer",
  fontFamily: "var(--font-family)", minHeight: "var(--touch-target)",
};
const tableStyle: React.CSSProperties = { width: "100%", borderCollapse: "collapse" };
const thStyle: React.CSSProperties = {
  textAlign: "left", padding: "var(--space-sm)", borderBottom: "2px solid var(--border-color)",
  fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", fontWeight: 700,
};
const cellStyle: React.CSSProperties = {
  padding: "var(--space-sm)", borderBottom: "1px solid var(--border-subtle)", fontSize: "var(--font-size-sm)",
};

export default HealthTracker;
