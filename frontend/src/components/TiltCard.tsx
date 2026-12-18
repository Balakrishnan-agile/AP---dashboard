import type { ReactNode } from "react";
import { useTilt } from "./useTilt";

interface TiltCardProps {
  className?: string;
  maxDegrees?: number;
  children: ReactNode;
}

export default function TiltCard({ className = "", maxDegrees = 10, children }: TiltCardProps) {
  const { ref, onMove, onLeave } = useTilt(maxDegrees);
  return (
    <div
      ref={ref}
      className={`card tilt ${className}`}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {children}
    </div>
  );
}