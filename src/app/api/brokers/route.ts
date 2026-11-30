import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getBrokers, createBroker } from "@/lib/data";
import { slugify } from "@/lib/utils";
import { requireApproved } from "@/lib/access";
import { isDuplicateError, cleanBrokerInput, readJsonBody } from "@/lib/validate";
import { audit } from "@/lib/audit";

export async function GET() {
  const gate = await requireApproved();
  if (gate.response) return gate.response;
  const brokers = await getBrokers();
  return NextResponse.json(brokers);
}

export async function POST(req: Request) {
  const gate = await requireApproved();
  if (gate.response) return gate.response;

  const body = await readJsonBody(req);
  if (!body) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });

  const clean = cleanBrokerInput(body);
  // Always normalise the slug — it becomes a public URL and a storage/DB key,
  // so a hand-posted value with spaces, slashes or capitals must not get through.
  const slug = slugify((typeof clean.slug === "string" && clean.slug) || String(clean.name || "new-broker")) || "new-broker";
  try {
    const created = await createBroker({ ...clean, slug });
    revalidateTag("brokers");
    revalidatePath("/our-team");
    revalidatePath("/");
    revalidatePath(`/broker/${slug}`);
    audit("broker.created", `broker:${slug}`, gate.user.email, `${gate.user.email} added broker ${created.name}`);
    return NextResponse.json(created, { status: 201 });
  } catch (err: unknown) {
    console.error("POST /api/brokers failed:", err);
    if (isDuplicateError(err)) {
      return NextResponse.json(
        { error: "A broker with this name already exists. Open that one to edit it, or change the name slightly." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Could not create broker" }, { status: 400 });
  }
}
