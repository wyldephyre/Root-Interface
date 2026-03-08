import React from "react";
import { useEmpireStatus } from "../hooks/useEmpireStatus";
import LoadingSkeleton from "../components/LoadingSkeleton";
import OfflineBanner from "../components/OfflineBanner";
import StatusBadge from "../components/StatusBadge";
import { EmpireLayerStatus } from "@jessica-interface/gen-shared";

const layerColors: Record<string, string> = {
  MPOW: "var(--layer-mpow)",
  WPMG: "var(--layer-wpmg)",
  Jessica: "var(--layer-jessica)",
  Nexus: "var(--layer-nexus)",
};

function relativeTime(iso: string): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Updated just now";
  if (mins < 60) return `Updated ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Updated ${hrs}h ago`;
  return `Updated ${Math.floor(hrs / 24)}d ago`;
}

const EmpireCard: React.FC<{ layer: EmpireLayerStatus }> = ({ layer }) => {
  const accent = layerColors[layer.layer] || "var(--text-secondary)";
  return (
    <div style={{ ...cardStyle, borderLeft: `4px solid ${accent}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--space-sm)" }}>
        <span style={{ fontSize: "var(--font-size-lg)", fontWeight: 700, color: accent }}>{layer.layer}</span>
        <StatusBadge label={layer.status} />
      </div>
      {layer.blockers.length > 0 && (
        <div style={{ marginBottom: "var(--space-sm)" }}>
          <span style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", fontWeight: 600 }}>Blockers:</span>
          <ul style={{ listStyle: "disc", paddingLeft: "var(--space-md)", margin: "var(--space-xs) 0 0" }}>
            {layer.blockers.slice(0, 3).map((b, i) => (
              <li key={i} style={{ fontSize: "var(--font-size-sm)", color: "var(--status-blocked)" }}>{b}</li>
            ))}
            {layer.blockers.length > 3 && (
              <li style={{ fontSize: "var(--font-size-sm)", color: "var(--text-muted)" }}>...</li>
            )}
          </ul>
        </div>
      )}
      <div style={{ marginBottom: "var(--space-xs)" }}>
        <span style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)" }}>Next: </span>
        <span style={{ fontWeight: 700 }}>{layer.nextAction || "None set"}</span>
      </div>
      <div style={{ fontSize: "var(--font-size-sm)", color: "var(--text-muted)" }}>
        {relativeTime(layer.lastUpdated)}
      </div>
    </div>
  );
};

const StatusBoard: React.FC = () => {
  const { layers, loading, error, refresh } = useEmpireStatus();

  return (
    <div style={panelStyle}>
      <div style={headerStyle}>
        <h2 style={{ fontSize: "var(--font-size-xl)", fontWeight: 700 }}>Empire Status</h2>
        <button onClick={refresh} style={refreshBtnStyle} aria-label="Refresh">
          Refresh
        </button>
      </div>
      {error?.cachedData && <OfflineBanner timestamp={error.cacheTimestamp} />}
      {loading && layers.length === 0 ? (
        <div style={gridStyle}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={cardStyle}><LoadingSkeleton lines={4} height="1.2rem" /></div>
          ))}
        </div>
      ) : layers.length === 0 ? (
        <div style={gridStyle}>
          <div style={emptyStateStyle}>
            {error
              ? `Couldn't load empire status: ${error.errorMessage}. Check server logs and Notion connection.`
              : "No empire status data."}
          </div>
        </div>
      ) : (
        <div style={gridStyle}>
          {layers.map((layer) => (
            <EmpireCard key={layer.layer} layer={layer} />
          ))}
        </div>
      )}
    </div>
  );
};

const panelStyle: React.CSSProperties = {
  flex: 1,
  overflowY: "auto",
  padding: "var(--space-md)",
};

const headerStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "var(--space-md)",
};

const refreshBtnStyle: React.CSSProperties = {
  background: "var(--bg-tertiary)",
  border: "1px solid var(--border-color)",
  color: "var(--text-primary)",
  padding: "var(--space-xs) var(--space-md)",
  borderRadius: "var(--radius)",
  cursor: "pointer",
  fontFamily: "var(--font-family)",
  fontSize: "var(--font-size-sm)",
  fontWeight: 600,
  minHeight: "var(--touch-target)",
};

const gridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: "var(--space-md)",
};

const cardStyle: React.CSSProperties = {
  background: "var(--bg-surface)",
  borderRadius: "var(--radius-lg)",
  padding: "var(--space-md)",
  border: "1px solid var(--border-subtle)",
};

const emptyStateStyle: React.CSSProperties = {
  gridColumn: "1 / -1",
  background: "var(--bg-surface)",
  borderRadius: "var(--radius-lg)",
  padding: "var(--space-md)",
  border: "1px solid var(--border-subtle)",
  color: "var(--text-secondary)",
  fontSize: "var(--font-size-sm)",
};

export default StatusBoard;
