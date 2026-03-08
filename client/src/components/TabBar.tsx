import React from "react";

export type PanelId = "status" | "health" | "tasks" | "calendar";

interface TabBarProps {
  active: PanelId;
  onSelect: (panel: PanelId) => void;
}

const tabs: { id: PanelId; label: string; icon: string }[] = [
  { id: "status", label: "Status", icon: "\u{1F4CA}" },
  { id: "health", label: "Health", icon: "\u{2764}" },
  { id: "tasks", label: "Tasks", icon: "\u{2705}" },
  { id: "calendar", label: "Calendar", icon: "\u{1F4C5}" },
];

const TabBar: React.FC<TabBarProps> = ({ active, onSelect }) => {
  return (
    <nav style={navStyle}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onSelect(tab.id)}
          style={{
            ...tabStyle,
            ...(active === tab.id ? activeTabStyle : {}),
          }}
          aria-current={active === tab.id ? "page" : undefined}
        >
          <span style={iconStyle}>{tab.icon}</span>
          <span style={labelStyle}>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
};

const navStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-around",
  alignItems: "center",
  height: "var(--tab-height)",
  background: "var(--bg-secondary)",
  borderTop: "1px solid var(--border-color)",
  flexShrink: 0,
};

const tabStyle: React.CSSProperties = {
  flex: 1,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "2px",
  background: "transparent",
  border: "none",
  color: "var(--text-muted)",
  cursor: "pointer",
  minHeight: "var(--touch-target)",
  padding: "var(--space-xs)",
  fontFamily: "var(--font-family)",
  transition: "color 0.15s",
};

const activeTabStyle: React.CSSProperties = {
  color: "var(--btn-primary)",
  fontWeight: 700,
};

const iconStyle: React.CSSProperties = {
  fontSize: "20px",
  lineHeight: 1,
};

const labelStyle: React.CSSProperties = {
  fontSize: "var(--font-size-sm)",
  lineHeight: 1,
};

export default TabBar;
