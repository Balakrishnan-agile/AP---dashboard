import type { ReactNode } from "react";

interface SidePanelProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export default function SidePanel({ title, onClose, children }: SidePanelProps) {
  return (
    <>
      <div className="panel-backdrop" onClick={onClose} />
      <aside className="side-panel" role="dialog" aria-label={title}>
        <div className="side-panel-head">
          <h3>{title}</h3>
          <button className="help-btn" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="side-panel-body">{children}</div>
      </aside>
    </>
  );
}