import Link from "next/link";
import { Plus, ChevronRight } from "lucide-react";
import { getPosts } from "@/lib/data";
import Pill, { PillVariant } from "@/components/ui/Pill";

export const dynamic = "force-dynamic";

function statusVariant(s: string): PillVariant {
  return s === "published" ? "green" : "amber";
}

/** "Jul 15, 2026" in Chicago time, or a dash when a post has never been published. */
function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", year: "numeric" });
}

const FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
];

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const filter = raw === "published" || raw === "draft" ? raw : "";

  const posts = await getPosts();
  // Anything that isn't published is hidden from the website, so it is a draft
  // as far as this list is concerned (covers the retired "scheduled" value).
  const bucket = (status?: string) => ((status || "").toLowerCase() === "published" ? "published" : "draft");
  const counts = { "": posts.length, published: 0, draft: 0 } as Record<string, number>;
  for (const p of posts) counts[bucket(p.status)] += 1;
  const shown = filter ? posts.filter((p) => bucket(p.status) === filter) : posts;

  return (
    <>
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Blog</h1>
          <p className="text-sm text-slate-500">Articles on ajcommercialgroup.com/blog</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Plain links, so the filter works without any script. The dropdown
              that used to sit here wasn't connected to anything. */}
          <nav className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-sm" aria-label="Filter posts">
            {FILTERS.map((f) => (
              <Link
                key={f.value || "all"}
                href={f.value ? `/admin/blog?status=${f.value}` : "/admin/blog"}
                aria-current={filter === f.value ? "page" : undefined}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap ${
                  filter === f.value ? "bg-slate-100 font-medium text-slate-900" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {f.label} ({counts[f.value]})
              </Link>
            ))}
          </nav>
          <Link href="/admin/blog/new" className="btn-primary text-sm px-4 py-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap">
            <Plus className="w-4 h-4" /> New post
          </Link>
        </div>
      </header>

      <div className="p-8">
        <div className="card overflow-x-auto">
          {shown.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              {filter === "draft" ? "No drafts." : "No posts yet."}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                <tr>
                  <th className="text-left px-5 py-3 font-medium">Post</th>
                  <th className="text-left px-5 py-3 font-medium">Category</th>
                  <th className="text-left px-5 py-3 font-medium">Status</th>
                  <th className="text-left px-5 py-3 font-medium">Published</th>
                  <th className="text-left px-5 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((p) => {
                  const state = bucket(p.status);
                  return (
                    <tr key={p.slug} className="table-row">
                      <td className="px-5 py-4">
                        <Link href={`/admin/blog/${p.slug}`} className="block">
                          <div className="font-medium">{p.title}</div>
                          <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{p.excerpt}</div>
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">{p.category}</td>
                      <td className="px-5 py-4">
                        <Pill variant={statusVariant(state)}>{state === "published" ? "Published" : "Draft"}</Pill>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-500 whitespace-nowrap">
                        {state === "published" ? formatDate(p.published_at || p.date) : "—"}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link href={`/admin/blog/${p.slug}`} aria-label={`Edit ${p.title}`}>
                          <ChevronRight className="w-4 h-4 text-slate-400 inline" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
