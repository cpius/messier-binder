import type { BinderCell } from "@/lib/queries";
import { countCompleted } from "@/lib/queries";

export default function BinderHeader({
  title,
  subtitle,
  cells,
}: {
  title: string;
  subtitle: React.ReactNode;
  cells: BinderCell[];
}) {
  const completed = countCompleted(cells);

  return (
    <header className="mb-8">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-muted">{subtitle}</p>

      <div className="mt-5 flex items-center gap-3">
        <div
          className="h-1.5 w-48 overflow-hidden rounded-full bg-surface-raised"
          role="progressbar"
          aria-valuenow={completed}
          aria-valuemin={0}
          aria-valuemax={110}
          aria-label="Objects photographed"
        >
          <div
            className="h-full rounded-full bg-accent transition-all"
            style={{ width: `${(completed / 110) * 100}%` }}
          />
        </div>
        <span className="font-mono text-sm text-muted">{completed} / 110</span>
      </div>
    </header>
  );
}
