import type { BinderCell } from "@/lib/queries";
import { countCompleted } from "@/lib/queries";

/**
 * Deliberately compact: every pixel here is taken from the grid, which has to
 * fit the viewport. Title and progress share one row from `sm` upward, and the
 * subtitle is dropped on the smallest screens.
 */
export default function BinderHeader({
  title,
  subtitle,
  cells,
  action,
  tabs,
}: {
  title: string;
  subtitle: React.ReactNode;
  cells: BinderCell[];
  /** Optional control on the right, e.g. the invite on someone else's binder. */
  action?: React.ReactNode;
  /** Catalogue switcher, shown beside the title. */
  tabs?: React.ReactNode;
}) {
  const completed = countCompleted(cells);
  const total = cells.length;

  return (
    <header className="flex shrink-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3 py-2 sm:px-5 sm:py-3">
      <div className="flex items-baseline gap-3">
        <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
          {title}
        </h1>
        {tabs}
        <p className="hidden text-sm text-muted md:block">{subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        {action}

        <div
          className="h-1 w-24 overflow-hidden rounded-full bg-surface-raised sm:w-36"
          role="progressbar"
          aria-valuenow={completed}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-label="Objects photographed"
        >
          <div
            className="h-full rounded-full bg-accent transition-all"
            style={{ width: `${(completed / total) * 100}%` }}
          />
        </div>
        <span className="font-mono text-xs text-muted">
          {completed} / {total}
        </span>
      </div>
    </header>
  );
}
