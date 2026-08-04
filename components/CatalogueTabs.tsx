import Link from "next/link";
import {
  CATALOGUE_IDS,
  getCatalogue,
  type CatalogueId,
} from "@/lib/catalogue";

/**
 * Switches between the Messier and Solar System binders.
 *
 * Plain links rather than client state, so each mode is a real URL that can be
 * shared and bookmarked. Messier is the bare path; only the other catalogue
 * carries ?c=, which keeps the common case clean.
 */
export default function CatalogueTabs({
  current,
  basePath,
}: {
  current: CatalogueId;
  basePath: string;
}) {
  return (
    <nav className="flex shrink-0 items-center gap-1" aria-label="Catalogue">
      {CATALOGUE_IDS.map((id) => {
        const active = id === current;
        return (
          <Link
            key={id}
            href={id === "messier" ? basePath : `${basePath}?c=${id}`}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-2.5 py-0.5 text-xs whitespace-nowrap transition ${
              active
                ? "bg-surface-raised text-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            {getCatalogue(id).label}
          </Link>
        );
      })}
    </nav>
  );
}
