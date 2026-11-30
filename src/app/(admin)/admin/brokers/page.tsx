import { Plus, UserPlus } from "lucide-react";
import Link from "next/link";
import { getBrokers, getProperties } from "@/lib/data";
import BrokerCard from "@/components/BrokerCard";

export const dynamic = "force-dynamic";

export default async function BrokersPage() {
  const [brokers, properties] = await Promise.all([getBrokers(), getProperties().catch(() => [])]);
  // Deals = listings this broker is assigned to — the same rule the public
  // profile uses. The card used to count a stored list that nothing updates
  // any more, so the number drifted (it said 63 for a broker with 80).
  const dealCount = (slug: string) =>
    properties.filter((p) => Array.isArray(p.broker_slugs) && p.broker_slugs.includes(slug)).length;

  return (
    <>
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Brokers</h1>
          <p className="text-sm text-slate-500">Manage broker profiles displayed on the team page</p>
        </div>
        <Link
          href="/admin/brokers/new"
          className="btn-primary text-sm px-4 py-2 rounded-lg flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add broker
        </Link>
      </header>

      <div className="p-8">
        <div className="grid grid-cols-3 gap-5">
          {brokers.map((b) => (
            <BrokerCard key={b.slug} broker={b} deals={dealCount(b.slug)} />
          ))}
          <Link
            href="/admin/brokers/new"
            className="card broker-card overflow-hidden cursor-pointer flex items-center justify-center"
            style={{ minHeight: 320, borderStyle: "dashed" }}
          >
            <div className="text-center p-6">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                <UserPlus className="w-6 h-6 text-slate-400" />
              </div>
              <div className="font-medium text-sm">Add a broker</div>
              <div className="text-xs text-slate-500 mt-1">Auto-publishes to the Our Team page</div>
            </div>
          </Link>
        </div>
      </div>
    </>
  );
}
