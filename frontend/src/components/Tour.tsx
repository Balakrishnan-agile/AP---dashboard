import { useState } from "react";

export interface TourStep {
  title: string;
  text: string;
}

interface TourProps {
  steps: TourStep[];
  onDone: () => void;
}

export default function Tour({ steps, onDone }: TourProps) {
  const [i, setI] = useState(0);
  const step = steps[i];
  const last = i === steps.length - 1;

  return (
    <div className="tour-backdrop">
      <div className="tour-card" role="dialog" aria-label="Page tour">
        <div className="tour-count">Step {i + 1} of {steps.length}</div>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        <div className="tour-actions">
          <button className="secondary" onClick={onDone}>Skip</button>
          <div className="tour-nav">
            <button className="secondary" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
            <button className="primary" onClick={() => (last ? onDone() : setI(i + 1))}>
              {last ? "Finish" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}