import { useEffect, useState } from "react";

export interface TourStep {
  title: string;
  text: string;
  target?: string;
}

interface TourProps {
  steps: TourStep[];
  onDone: () => void;
}

export default function Tour({ steps, onDone }: TourProps) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  useEffect(() => {
    const el = step.target ? document.querySelector(`[data-tour="${step.target}"]`) : null;
    if (!el) {
      setBox(null);
      return;
    }
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    const measure = () => setBox(el.getBoundingClientRect());
    const t = setTimeout(measure, 350);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, [step.target, i]);

  const pad = 8;
  const cardWidth = 300;
  const cardHeight = 190;

  // Beside the highlighted element when there is one, otherwise centred on screen
  const left = box
    ? Math.min(box.right + 16, window.innerWidth - cardWidth - 16)
    : window.innerWidth / 2 - cardWidth / 2;
  const top = box
    ? Math.min(Math.max(16, box.top), window.innerHeight - cardHeight - 16)
    : window.innerHeight / 2 - cardHeight / 2;

  return (
    <div className="tour-layer">
      {box && (
        <div
          className="tour-spot"
          style={{
            top: box.top - pad,
            left: box.left - pad,
            width: box.width + pad * 2,
            height: box.height + pad * 2,
          }}
        />
      )}
      <div
        className="tour-card"
        role="dialog"
        aria-label="Page tour"
        style={{ top, left, width: cardWidth, zIndex: 400, pointerEvents: "auto" }}
      >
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