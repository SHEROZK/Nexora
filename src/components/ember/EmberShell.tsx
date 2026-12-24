import { mailto, site, socialProfiles, whatsapp } from "@/config/site";
import { EmberNav } from "./EmberNav";
import { EmberContact } from "./EmberContact";
import { EmberTransition } from "./EmberTransition";
import { PixelCoder } from "./coder/PixelCoder";
import "./ember.css";

const callMessage = "Hi, I would like to book a short call about software for my business.";

/** The frame of every public page: the paper-glass bar, the page, the ink contact band as the footer, and the shutter between pages. */
export function EmberShell({ children }: { children: React.ReactNode }) {
  return (
    <div data-direction="ember">
      <EmberNav name={site.name} whatsapp={whatsapp(callMessage)} email={site.email} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <EmberContact
        email={site.email}
        mailto={mailto()}
        whatsapp={whatsapp(callMessage)}
        available={site.availability.open}
        availability={site.availability.open ? site.availability.label : site.availability.closedLabel}
        location={site.location}
        timezone={site.timezone}
        socials={socialProfiles}
        name={site.name}
      />
      <PixelCoder />
      <EmberTransition />
    </div>
  );
}
