import React from "react";

interface Props {
  lines?: number;
  height?: string;
}

const LoadingSkeleton: React.FC<Props> = ({ lines = 3, height = "1rem" }) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          style={{
            height,
            background: "var(--bg-tertiary)",
            borderRadius: "var(--radius)",
            animation: "skeleton-pulse 1.5s infinite ease-in-out",
            width: i === lines - 1 ? "60%" : "100%",
          }}
        />
      ))}
      <style>{`
        @keyframes skeleton-pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.8; }
        }
      `}</style>
    </div>
  );
};

export default LoadingSkeleton;
