import { useState } from "react";

interface Segment {
  label: string;
  value: number;
  color: string;
}

interface DonutProps {
  segments: Segment[];
  centerLabel: string;
  centerValue: string;
  size?: number;
  onSegmentClick?: (label: string) => void;
}

export default function Donut({ segments, centerLabel, centerValue, size = 180, onSegmentClick }: DonutProps) {
  const [hover, setHover] = useState<string | null>(null);
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 70;
  const c = 2 * Math.PI * r;
  let offset = 0;

  const active = hover ? segments.find((s) => s.label === hover) : null;
  const shownLabel = active ? active.label : centerLabel;
  const shownValue = active
    ? `₹${(active.value / 100000).toFixed(2)} L`
    : centerValue;

  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox="0 0 180 180" className="donut-svg">
        <circle cx="90" cy="90" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="26" />
        {segments.map((seg) => {
          const len = (seg.value / total) * c;
          const dash = `${len} ${c - len}`;
          const isHover = hover === seg.label;
          const dimmed = hover !== null && !isHover;
          const el = (
            <circle
              key={seg.label}
              cx="90"
              cy="90"
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={isHover ? 32 : 26}
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              transform="rotate(-90 90 90)"
              className={`donut-seg ${isHover ? "is-hover" : ""} ${dimmed ? "is-dim" : ""}`}
              style={{ cursor: onSegmentClick && seg.value > 0 ? "pointer" : "default" }}
              onMouseEnter={() => setHover(seg.label)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSegmentClick?.(seg.label)}
            />
          );
          offset += len;
          return el;
        })}
        <text x="90" y="82" textAnchor="middle" className="donut-label">{shownLabel}</text>
        <text x="90" y="104" textAnchor="middle" className="donut-value">{shownValue}</text>
      </svg>

      <ul className="donut-legend">
        {segments.map((seg) => (
          <li
            key={seg.label}
            className={hover === seg.label ? "is-hover" : hover ? "is-dim" : ""}
            onMouseEnter={() => setHover(seg.label)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="donut-dot" style={{ background: seg.color }} />
            <span className="donut-name">{seg.label}</span>
            <span className="donut-num">{seg.value > 0 ? Math.round((seg.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}