export default function Skeleton({ rows = 3, height = "h-24", columns = 1 }) {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse divide-y divide-border">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`flex items-center gap-6 ${height}`}>
          {Array.from({ length: columns }, (_, j) => (
            <div key={j} className="h-2/3 flex-1 bg-bg-subtle" />
          ))}
        </div>
      ))}
    </div>
  );
}
