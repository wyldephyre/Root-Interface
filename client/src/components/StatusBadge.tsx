import React from "react";

interface Props {
  label: string;
  colorVar?: string;
}

const colorMap: Record<string, string> = {
  ACTIVE: "var(--status-active)",
  HOLD: "var(--status-hold)",
  BLOCKED: "var(--status-blocked)",
  COMPLETE: "var(--status-complete)",
  PLANNING: "var(--status-planning)",
  "Todo": "var(--text-secondary)",
  "In Progress": "var(--status-hold)",
  "Done": "var(--status-complete)",
  "Blocked": "var(--status-blocked)",
  "P1 Critical": "var(--priority-p1)",
  "P2 High": "var(--priority-p2)",
  "P3 Normal": "var(--priority-p3)",
  "P4 Low": "var(--priority-p4)",
};

const StatusBadge: React.FC<Props> = ({ label, colorVar }) => {
  const color = colorVar || colorMap[label] || "var(--text-secondary)";
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: "var(--radius)",
        fontSize: "var(--font-size-sm)",
        fontWeight: 700,
        color,
        border: `1px solid ${color}`,
        lineHeight: 1.4,
      }}
    >
      {label}
    </span>
  );
};

export default StatusBadge;
