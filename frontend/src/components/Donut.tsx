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
}

export default function Donut({ segments, centerLabel, centerValue, size = 180 }: DonutProps) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 70;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox="0 0 180 180">
        <circle cx="90" cy="90" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="22" />
        {segments.map((seg) => {
          const len = (seg.value / total) * c;
          const dash = `${len} ${c - len}`;
          const el = (
            <circle
              key={seg.label}
              cx="90"
              cy="90"
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="22"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              transform="rotate(-90 90 90)"
              className="donut-seg"
            />
          );
          offset += len;
          return el;
        })}
        <text x="90" y="84" textAnchor="middle" className="donut-label">{centerLabel}</text>
        <text x="90" y="106" textAnchor="middle" className="donut-value">{centerValue}</text>
      </svg>

      <ul className="donut-legend">
        {segments.map((seg) => (
          <li key={seg.label}>
            <span className="donut-dot" style={{ background: seg.color }} />
            <span className="donut-name">{seg.label}</span>
            <span className="donut-num">{seg.value > 0 ? Math.round((seg.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}