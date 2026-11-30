export function Loader({ label }: { label: string }) {
  return (
    <div className="loader" role="status">
      <div className="label">
        {label}…
        <div className="bar"><i style={{ width: '30%' }} /></div>
      </div>
    </div>
  );
}

