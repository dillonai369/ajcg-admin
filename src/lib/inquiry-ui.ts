/**
 * Presentation helpers for leads in the admin (list, detail, dashboard).
 * Pure functions — safe to import from server and client components.
 */
import type { Inquiry } from "./data";
import { formatDetailValue, humanizeKey } from "./lead-forms";

/** "Oct 2, 3:14 PM" in Chicago time; falls back gracefully on bad input. */
export function formatWhen(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** A line that is a form field written out as "Label: value" (how older rows stored every field). */
const DETAIL_LINE_RE = /^[A-Z][\w\s'()/-]{0,40}: /;
/** Junk line older rows carry from a hidden form input ("Submitting: 0"). */
const JUNK_LINE_RE = /^submitting:\s*\d*$/i;

/** The visitor's own note, if they wrote one — the first paragraph of `message`. */
export function leadNote(q: Inquiry): string {
  const m = (q.message || "").trim();
  if (!m) return "";
  const lines = m
    .split("\n\n")[0]
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !JUNK_LINE_RE.test(l));
  if (lines.length === 0) return "";
  // Legacy rows have no separate note: the whole message is "Label: value"
  // lines (one or several). A first paragraph made only of those is not a note.
  if (lines.every((l) => DETAIL_LINE_RE.test(l))) return "";
  return lines.join("\n");
}

/**
 * Structured details for display. New rows have `details`; old rows only have
 * the "Label: value" text block in `message`, which this parses back out so
 * historical leads read the same way as new ones.
 */
export function leadDetails(q: Inquiry): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  if (q.details && typeof q.details === "object" && Object.keys(q.details).length > 0) {
    for (const [k, v] of Object.entries(q.details)) {
      const val = formatDetailValue(v);
      if (val.trim()) out.push([humanizeKey(k), val]);
    }
    return out;
  }
  const m = (q.message || "").trim();
  if (!m) return out;
  const paragraphs = m.split("\n\n");
  const block = paragraphs.length > 1 ? paragraphs.slice(1).join("\n") : leadNote(q) ? "" : m;
  for (const line of block.split("\n")) {
    const idx = line.indexOf(": ");
    if (idx > 0 && idx < 48) {
      const label = line.slice(0, idx).trim();
      const val = line.slice(idx + 2).trim();
      if (label.toLowerCase() === "submitting") continue; // junk line, see JUNK_LINE_RE
      if (val) out.push([label, val]);
    }
  }
  return out;
}

/** One line for the list view: note if present, else the first couple of details. */
export function leadSummary(q: Inquiry): string {
  const note = leadNote(q);
  if (note) return note;
  return leadDetails(q)
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");
}
