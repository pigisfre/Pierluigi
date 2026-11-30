import { useProgress } from '@react-three/drei';

export function CanvasLoader({ label }: { label: string }) {
  const { progress, active } = useProgress();
  if (!active) return null;
  const pct = Math.round(progress);
  return (
    <div className="loader" role="status">
      <div className="label">
        {label}…
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        <span>{pct}%</span>
      </div>
    </div>
  );
}
