import Link from "next/link";
import { Download, Inbox } from "lucide-react";
import { getInquiries, getBrokers, type Inquiry } from "@/lib/data";
import { FORM_TYPES, formTypeLabel } from "@/lib/lead-forms";
import { formatWhen, leadSummary } from "@/lib/inquiry-ui";

export const dynamic = "force-dynamic";

/**
 * Lead log. A read-only record of every form submission from the public site:
 * when it came in, which form, who, and what they wrote.
 *
 * AJCG works its leads in GoHighLevel (every submission is relayed there, and
 * that is where alerts and follow-up happen), so there is deliberately no
 * status, assignment or notes here — those sat unused and made 50 handled
 * leads read as "50 new".
 */
export default async function InquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined)) || "";
  const type = one("type");
  const q = one("q");

  const [inquiries, brokers] = await Promise.all([
    getInquiries({ formType: type || undefined, search: q || undefined }).catch(() => [] as Inquiry[]),
    getBrokers().catch(() => []),
  ]);
  const brokerName = (slug?: string) => brokers.find((b) => b.slug === slug)?.name || slug || "";

  const exportQs = new URLSearchParams();
  if (type) exportQs.set("type", type);
  if (q) exportQs.set("q", q);

  return (
    <>
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Inquiries</h1>
          <p className="text-sm text-slate-500">
            {inquiries.length} lead{inquiries.length === 1 ? "" : "s"}
            {type || q ? " match" : " from the website"} · follow-up happens in GoHighLevel
          </p>
        </div>
        <a
          href={`/api/inquiries/export${exportQs.toString() ? `?${exportQs}` : ""}`}
          className="btn-ghost text-sm px-3 py-2 rounded-lg border border-slate-200 flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-4 h-4" /> Export CSV
        </a>
      </header>

      <div className="p-8">
        <form method="get" className="card p-4 mb-5 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="field-label" htmlFor="lead-search">Search</label>
            <input id="lead-search" className="field-input" name="q" defaultValue={q} placeholder="Name, email, phone, or anything they wrote" />
          </div>
          <div>
            <label className="field-label" htmlFor="lead-form">Form</label>
            <select id="lead-form" className="field-input" name="type" defaultValue={type}>
              <option value="">All forms</option>
              {Object.entries(FORM_TYPES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary text-sm px-4 py-2 rounded-lg">Search</button>
          {type || q ? (
            <Link href="/admin/inquiries" className="text-sm text-slate-500 underline px-2 py-2">Clear</Link>
          ) : null}
        </form>

        {/* overflow-x-auto: on a narrow window the table scrolls sideways inside
            the card instead of having its last column cut off. */}
        <div className="card overflow-x-auto">
          {inquiries.length === 0 ? (
            <div className="px-6 py-14 text-center text-slate-500">
              <Inbox className="w-8 h-8 mx-auto mb-3 text-slate-300" />
              <div className="font-medium text-slate-700">No leads{type || q ? " match this search" : " yet"}</div>
              <div className="text-sm mt-1">Every form on ajcommercialgroup.com is recorded here the moment it&apos;s submitted.</div>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="text-left font-medium px-5 py-3">Received</th>
                  <th className="text-left font-medium px-5 py-3">Lead</th>
                  <th className="text-left font-medium px-5 py-3">Form</th>
                  <th className="text-left font-medium px-5 py-3">What they sent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inquiries.map((lead) => {
                  const summary = leadSummary(lead);
                  return (
                    <tr key={lead.id} className="hover:bg-slate-50 align-top">
                      <td className="px-5 py-3 whitespace-nowrap text-slate-500">{formatWhen(lead.created_at)}</td>
                      <td className="px-5 py-3 min-w-[180px]">
                        <Link href={`/admin/inquiries/${lead.id}`} className="font-medium hover:underline">
                          {lead.name}
                        </Link>
                        <div className="text-xs text-slate-500 break-all">
                          {lead.email}{lead.email && lead.phone ? " · " : ""}{lead.phone}
                        </div>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">{formTypeLabel(lead.form_type || lead.source)}</td>
                      <td className="px-5 py-3 text-slate-600 min-w-[220px]">
                        {lead.property_slug || lead.broker_slug ? (
                          <div className="text-xs text-slate-500 mb-0.5">
                            {lead.property_slug ? (
                              <Link href={`/admin/listings/${lead.property_slug}`} className="underline decoration-slate-300">
                                {lead.property_slug}
                              </Link>
                            ) : null}
                            {lead.property_slug && lead.broker_slug ? " · " : ""}
                            {lead.broker_slug ? <span>for {brokerName(lead.broker_slug)}</span> : null}
                          </div>
                        ) : null}
                        <Link href={`/admin/inquiries/${lead.id}`} className="line-clamp-2 hover:text-slate-900">
                          {summary || <span className="text-slate-400">No message</span>}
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
