import type { Metadata } from "next";
import { contactPageSchema, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { FaWhatsapp } from "react-icons/fa6";
import { mailto, site, socialProfiles, whatsapp } from "@/config/site";
import { formBackendConfigured } from "@/lib/contact";
import { KineticTitle } from "@/components/ember/lab/KineticTitle";
import { TiltScope } from "@/components/ember/lab/TiltScope";
import { Envelope } from "@/components/ember/contact/Envelope";
import { FormCard } from "@/components/ember/contact/FormCard";
import "./contact.css";

const description =
  "Start a project or a conversation with Nexora: product builds, AI features and engineering work.";

export const metadata: Metadata = pageMetadata({ title: "Contact: start a project", description, path: "/contact" });

// The same list as the Contact page.
const helpful = [
  "What the product is and who uses it",
  "What exists today: nothing, a design, a prototype, a live system",
  "The part that is stuck or missing",
  "Any date that matters",
];

export default function ContactPage() {
  // Decided at build time from server-only environment variables.
  const serverDelivery = formBackendConfigured();
  const elsewhere = [...socialProfiles, ...(site.resume ? [{ id: "resume", label: "Résumé", href: site.resume }] : [])];

  return (
    <>
      <JsonLd data={contactPageSchema(description)} />
      <TiltScope className="ct-page">
        <header className="ep-head em-wrap ct-head" data-coder-stage="write">
          <div>
            <KineticTitle kicker="( Contact )" text="Have something ambitious in mind?" keys={["ambitious"]} />
            <p className="ep-lead mt-8" data-rise>
              I take on product builds, AI features and the engineering underneath them. WhatsApp is the quickest way to reach
              me; the form below suits a longer brief.
            </p>
          </div>
          <Envelope items={helpful} />
        </header>

        <div className="ct-main em-wrap">
          <FormCard serverDelivery={serverDelivery} />

          <aside className="ct-aside" aria-label="Other ways to reach me">
            <a href={whatsapp()} target="_blank" rel="noopener noreferrer" className="ct-tile ct-tile--blood" data-rise>
              <span className="em-label">WhatsApp · quickest</span>
              <span className="ct-tile__main">
                <FaWhatsapp aria-hidden="true" className="size-6" />
                Chat on WhatsApp
              </span>
              <span className="sr-only">(opens WhatsApp)</span>
            </a>
            <a href={mailto()} className="ct-tile" data-rise>
              <span className="em-label">Email</span>
              <span className="ct-tile__main ct-tile__email">{site.email}</span>
            </a>
            <div className="ct-tile ct-tile--ink" data-rise>
              <span className="em-label">Availability</span>
              <span className="ct-tile__main ct-tile__status">
                <span className="ct-dot" data-open={site.availability.open} aria-hidden="true" />
                {site.availability.open ? site.availability.label : site.availability.closedLabel}
              </span>
              <span className="ct-tile__note">
                {site.location} · {site.timezone}. Remote by default.
              </span>
            </div>
            {elsewhere.length > 0 && (
              <div className="ct-tile" data-rise>
                <span className="em-label">Elsewhere</span>
                <ul className="ct-tile__links">
                  {elsewhere.map((s) => (
                    <li key={s.id}>
                      <a href={s.href} target="_blank" rel="noopener noreferrer">
                        {s.label} <span aria-hidden="true">↗</span>
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </TiltScope>
    </>
  );
}
