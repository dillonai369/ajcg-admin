import Link from "next/link";
import { notFound } from "next/navigation";
import { getProperty, getBrokers } from "@/lib/data";
import type { Metadata } from "next";
import type { Broker } from "@/lib/types";
import { isPubliclyVisibleProperty } from "@/lib/visibility";
import { buildListingMetaTitle, buildListingMetaDescription } from "@/lib/listing-seo";
import SmartForm from "@/components/public/SmartForm";
import { normalizeImageUrl, optimizedImage, cssUrl } from "@/lib/image-url";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const property = await getProperty(slug);
  // Treat non-public (e.g. draft/off-market) listings as absent so their
  // title/description never leak into <head>.
  if (!property || !isPubliclyVisibleProperty(property)) {
    return { title: "Listing — AJ Commercial Group", robots: { index: false, follow: false } };
  }
  // House SEO template (see src/lib/listing-seo.ts) is the default for every
  // listing; a value typed in the admin's SEO fields overrides it.
  const title = (property.meta_title || "").trim() || buildListingMetaTitle(property);
  // Guard against the full multi-paragraph listing description going out as a
  // meta description; the house template (~180 chars) is left intact — Google
  // trims the snippet itself and often shows more than 160 on desktop.
  const description = clip((property.meta_description || "").trim() || buildListingMetaDescription(property), 300);
  const hero = normalizeImg(property.hero_image || property.images?.[0]) || "/assets/og-image.jpg";
  return {
    title,
    description,
    alternates: { canonical: `/property/${slug}` },
    // Per-page share card: a listing link on LinkedIn/iMessage now shows the
    // building, not the homepage team photo. A page-level openGraph replaces
    // the root one entirely, so site name/locale are restated here.
    openGraph: {
      type: "article",
      siteName: "AJ Commercial Group",
      locale: "en_US",
      title,
      description,
      url: `/property/${slug}`,
      images: [{ url: hero, alt: property.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [hero] },
  };
}

function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 80))}…`;
}

const ACTIVE_STATUSES = new Set(["for sale", "under contract", "coming soon"]);

// Raw URL — used for the Open Graph share image, which must be a plain
// absolute-able URL (social crawlers don't resolve our /_next/image proxy).
const normalizeImg = normalizeImageUrl;

// Broker card photos render ~140px wide.
function brokerCardPhoto(b: Broker) {
  return optimizedImage(b.card_photo_url || b.photo_url, 640);
}

/**
 * Single property page. Port of any property-*.html (template:
 * property-1016-e-division-st-1025.html).
 *
 * Layout:
 *  • property-hero with linear gradient + cover image + address + units.
 *  • property-body grid: left content (description + highlights),
 *    right "Key Details" card built from optional fields.
 *  • Optional photo gallery (when images.length > 1).
 *  • Optional Sales Team strip if property.broker_slugs contains broker slugs.
 *  • Closing CTA.
 */
export default async function PropertyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const property = await getProperty(slug);
  // 404 anything not publicly visible. Public detail pages read via the Supabase
  // service-role key (RLS bypassed), so without this guard a `draft`/off-market
  // listing — with price, NOI, cap rate — would be fully viewable to anyone who
  // guesses the address-derived slug. Mirrors the DB's public-read RLS policy.
  if (!property || !isPubliclyVisibleProperty(property)) notFound();

  // Full-bleed hero: 1920 covers desktop; optimizer still re-encodes to WebP.
  const hero = optimizedImage(property.hero_image || property.images?.[0], 1920);
  const galleryImages = (property.images || []).filter((url) => url && url !== property.hero_image);

  // Sales team — look up broker docs by slug.
  let team: Broker[] = [];
  if (property.broker_slugs && property.broker_slugs.length > 0) {
    const allBrokers = await getBrokers();
    // Preserve the order from broker_slugs so Joey/Anthony lead, then specific brokers.
    team = property.broker_slugs
      .map((slug) => allBrokers.find((b) => b.slug === slug))
      .filter((b): b is Broker => !!b);
  }

  // Build the "Key Details" rows from whichever optional fields exist.
  // Order mirrors the legacy static-site property pages.
  const facts: Array<{ label: string; value: string }> = [];
  if (property.address) facts.push({ label: "Address", value: property.address });
  else if (property.location) facts.push({ label: "Address", value: property.location });
  if (property.type) facts.push({ label: "Asset Type", value: property.type });
  if (property.submarket) facts.push({ label: "Submarket", value: property.submarket });
  if (property.neighborhood) facts.push({ label: "Neighborhood", value: property.neighborhood });
  if (property.units) facts.push({ label: "Total Units", value: property.units });
  if (property.year_built) facts.push({ label: "Year Built", value: property.year_built });
  if (property.year_renovated) facts.push({ label: "Year Renovated", value: property.year_renovated });
  if (property.total_sqft) facts.push({ label: "Total SqFt", value: property.total_sqft });
  if (property.lot_size) facts.push({ label: "Lot Size", value: property.lot_size });
  if (property.building_class) facts.push({ label: "Building Class", value: property.building_class });
  if (property.parking) facts.push({ label: "Parking", value: property.parking });
  if (property.heating) facts.push({ label: "Heating", value: property.heating });
  if (property.cap_rate) facts.push({ label: "Cap Rate", value: property.cap_rate });
  if (property.noi) facts.push({ label: "NOI", value: property.noi });
  if (property.gross_income) facts.push({ label: "Gross Income", value: property.gross_income });
  if (property.sale_price && !property.hide_sale_price) facts.push({ label: "Sale Price", value: property.sale_price });
  if (property.sale_date) facts.push({ label: "Sale Date", value: property.sale_date });

  return (
    <>
      <section
        className="property-hero"
        style={{
          background: `linear-gradient(180deg, rgba(15,26,46,0.30) 0%, rgba(15,26,46,0.65) 100%), ${cssUrl(hero)} center/cover, linear-gradient(135deg, var(--navy) 0%, var(--navy-light) 100%)`,
        }}
      >
        <div className="wrap" style={{ height: "100%", display: "flex", alignItems: "flex-end" }}>
          <div className="property-hero-meta" style={{ position: "static", paddingBottom: 30 }}>
            <div className="breadcrumb">
              <Link href="/recently-sold" style={{ color: "var(--gold)" }}>
                ‹ Back to Listings
              </Link>
            </div>
            <h1>{property.name}</h1>
            <div className="property-loc">{property.location || property.address}</div>
          </div>
        </div>
      </section>

      <section className="property-body">
        <div className="wrap">
          <div className="property-grid">
            <div className="property-content">
              <h2>Property Overview</h2>
              <p>{property.body || property.description}</p>

              {property.highlights && property.highlights.length > 0 && (
                <>
                  <h2 style={{ marginTop: 40 }}>Property Highlights</h2>
                  <ul className="feature-list">
                    {property.highlights.map((h, i) => (
                      <li key={i}>
                        <span className="check">✓</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div>
              {facts.length > 0 && (
                <div className="property-facts">
                  <h2>Key Details</h2>
                  <ul>
                    {facts.map((f, i) => (
                      <li key={i}>
                        <span className="fact-label">{f.label}</span>
                        <span className="fact-value">{f.value}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {galleryImages.length > 0 && (
            <div style={{ marginTop: 48 }}>
              <h2 style={{ marginBottom: 20 }}>Photos</h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: 16,
                }}
              >
                {galleryImages.map((src, i) => {
                  // Gallery tiles are ≤ ~420px wide; 828 covers 2x screens.
                  const url = optimizedImage(src, 828);
                  return (
                    <div
                      key={i}
                      style={{
                        aspectRatio: "4 / 3",
                        backgroundImage: cssUrl(url),
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        borderRadius: "var(--radius)",
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {team.length > 0 && (
            <div className="property-brokers-row">
              <div className="property-brokers-head">
                {/* Heading wording per the client (Mary, 2026-12-02): "Sales Team". */}
                <h2>Sales Team</h2>
              </div>
              <div className="property-brokers-cards">
                {team.map((b, i) => {
                  // Wording per the client (Mary, 2026-11): lead broker is the "Transacting
                  // Broker"; everyone after stays "Co-Broker".
                  const label = i === 0 ? "Transacting Broker" : "Co-Broker";
                  const photo = brokerCardPhoto(b);
                  return (
                    <Link key={b.slug} href={`/broker/${b.slug}`} className="property-broker property-broker-link">
                      <div className="label">{label}</div>
                      <div className="photo">
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={photo} alt={b.name} />
                        ) : null}
                      </div>
                      <div className="name">{b.name}</div>
                      <div className="role">{b.title}</div>
                      <div className="contact-line">
                        {b.phone && !b.hide_phone ? <>{b.phone} · </> : null}
                        {b.email}
                      </div>
                      <div className="broker-cta">View full profile →</div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {ACTIVE_STATUSES.has((property.status || "").toLowerCase()) && (
        <section className="form-section">
          <div className="wrap">
            <SmartForm
              className="form-card"
              formType="property"
              intro={
                <>
                  <h2>Ask about {property.name}</h2>
                  <p className="form-lede">
                    Request the offering memorandum, financials, or a showing. Goes straight to our sales team.
                  </p>
                </>
              }
            >
              {/* Ties the lead to this listing in the admin — the only way a
                  broker can tell which building someone asked about. */}
              <input type="hidden" name="property_slug" value={property.slug} />
              <input type="hidden" name="property_name" value={property.name} />
              {team[0] ? <input type="hidden" name="broker_slug" value={team[0].slug} /> : null}
              <div className="form-grid">
                <div>
                  <label className="form-label">First Name</label>
                  <input className="form-input" type="text" name="first_name" required />
                </div>
                <div>
                  <label className="form-label">Last Name</label>
                  <input className="form-input" type="text" name="last_name" required />
                </div>
              </div>
              <div className="form-grid">
                <div>
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" name="email" required />
                </div>
                <div>
                  <label className="form-label">Phone</label>
                  <input className="form-input" type="tel" name="phone" required />
                </div>
              </div>
              <div className="form-grid full">
                <div>
                  <label className="form-label">What would you like?</label>
                  <select className="form-select" name="inquiry_type" required defaultValue="">
                    <option value="" disabled>Select one…</option>
                    <option>Offering memorandum &amp; financials</option>
                    <option>Schedule a showing</option>
                    <option>Make an offer</option>
                    <option>General question</option>
                  </select>
                </div>
              </div>
              <div className="form-grid full">
                <div>
                  <label className="form-label">Anything else?</label>
                  <textarea className="form-textarea" name="message"></textarea>
                </div>
              </div>
              <label className="form-consent">
                <input type="checkbox" name="sms_consent" value="yes" />
                <span>
                  I agree to receive SMS text messages from AJ Commercial Group Inc. at the number provided. Consent is
                  not a condition of any purchase. Msg &amp; data rates may apply. Msg frequency varies. Reply HELP for
                  help, STOP to cancel. See our{" "}
                  <a href="/privacy" style={{ textDecoration: "underline" }}>Privacy Policy</a>.
                </span>
              </label>
              <button type="submit" className="btn btn-primary form-submit btn-arrow">
                Send Request
              </button>
            </SmartForm>
          </div>
        </section>
      )}

      <section className="cta-block">
        <div className="wrap">
          <div className="cta-grid">
            <div>
              <div className="eyebrow on-dark">Inspired By This Deal?</div>
              <h2>Could yours be the next one we close?</h2>
              <p>
                Whether you&apos;re thinking about selling, repositioning, or executing a 1031 exchange — start with a
                real conversation. We&apos;ll listen first and give you actual numbers, not just a pitch.
              </p>
            </div>
            <div className="cta-actions">
              <Link href="/selling" className="btn btn-primary btn-arrow" style={{ justifyContent: "center", padding: "18px 30px" }}>
                Get a Free Valuation
              </Link>
              <div>
                <div className="cta-phone-label">Or call directly</div>
                <a href="tel:6308957989" className="cta-phone">(630) 895-7989</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
