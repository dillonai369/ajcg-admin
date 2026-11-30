import { after, NextRequest, NextResponse } from "next/server";
import { getInquiry, deleteInquiry, logActivity } from "@/lib/data";
import { requireApproved } from "@/lib/access";

type Ctx = { params: Promise<{ id: string }> };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_req: NextRequest, ctx: Ctx) {
  const gate = await requireApproved();
  if (gate.response) return gate.response;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const row = await getInquiry(id);
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(row);
}

// There is deliberately no PATCH: leads are worked in GoHighLevel. This admin
// only shows what came in (and lets junk be deleted).
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const gate = await requireApproved();
  if (gate.response) return gate.response;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  try {
    const ok = await deleteInquiry(id);
    if (!ok) return NextResponse.json({ error: "not found" }, { status: 404 });
    const actor = gate.user.email;
    after(() =>
      logActivity({ kind: "inquiry.deleted", entity: `inquiry:${id}`, actor, summary: `${actor} deleted a lead` }).catch(() => {}),
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/inquiries/:id failed:", err);
    return NextResponse.json({ error: "Could not delete inquiry" }, { status: 500 });
  }
}
