import React from "react";

interface Props {
  timestamp?: string;
}

const OfflineBanner: React.FC<Props> = ({ timestamp }) => {
  const timeStr = timestamp ? new Date(timestamp).toLocaleString() : "unknown";
  return (
    <div style={bannerStyle}>
      Offline — showing cached data [{timeStr}]
    </div>
  );
};

const bannerStyle: React.CSSProperties = {
  background: "var(--toast-info-bg)",
  color: "var(--text-white)",
  padding: "var(--space-xs) var(--space-md)",
  fontSize: "var(--font-size-sm)",
  textAlign: "center",
  fontWeight: 600,
};

export default OfflineBanner;
