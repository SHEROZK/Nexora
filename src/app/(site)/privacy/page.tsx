import type { Metadata } from "next";
import { mailto, site } from "@/config/site";
import { PageIntro } from "@/components/ui/PageIntro";
import { gaId } from "@/lib/googleAnalytics";
import { pageMetadata } from "@/lib/seo";

/**
 * What the site collects and why. Keep it in step with the code: the contact route, the
 * analytics in the root layout, Google Analytics and the Meta Pixel. Change `updated` with every edit.
 */

const description = `What ${site.name} collects when you visit this site or contact us, why, and how to have it removed.`;

export const metadata: Metadata = pageMetadata({ title: "Privacy policy", description, path: "/privacy" });

const updated = "23 December 2026";

const sections: { title: string; body: React.ReactNode[] }[] = [
  {
    title: "Who we are",
    body: [
      `${site.name} is a software development practice in ${site.location}. This policy covers ${site.domain} and the conversations that start from it or from our ads.`,
    ],
  },
  {
    title: "When you contact us",
    body: [
      "The contact form asks for your name, email, company, the kind of project and a message. They are sent to us by email and are not stored in a database on this site.",
      "If you message us on WhatsApp, or reply to one of our Facebook or Instagram ads, we receive what you send there. WhatsApp and Meta handle that data under their own policies.",
      "We use these details only to reply to you and to prepare any proposal you ask for. We keep them for as long as we are talking, and afterwards only as long as our business records require.",
    ],
  },
  {
    title: "Analytics",
    body: [
      "Vercel Web Analytics counts page views without cookies and without identifying you. We see totals, such as how many people opened a page, and nothing about a particular visitor.",
    ],
  },
  // Listed only while it is switched on.
  ...(gaId
    ? [
        {
          title: "Google Analytics",
          body: [
            "We use Google Analytics to see how people find this site, which pages they read, and whether they press a WhatsApp or email link or send the contact form. It sets cookies and sends Google your pages, your device and browser type, and your approximate location. We never send it your name, email or message, and its advertising features are switched off.",
            <>
              You can stop this by blocking cookies in your browser, or with{" "}
              <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="link">
                Google&rsquo;s opt-out add-on
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              .
            </>,
          ],
        },
      ]
    : []),
  {
    title: "Meta Pixel",
    body: [
      "We use the Meta Pixel to measure our Facebook and Instagram ads. It sets cookies and tells Meta which pages you open here, and when you press a WhatsApp button or send the contact form. Meta may use this to show you our ads later, and to tell us how many people an ad brought to the site.",
      <>
        You can stop this by blocking third-party cookies in your browser, or in your Facebook or Instagram settings
        under <em>Ad preferences</em>. Meta explains what it does with the data in its{" "}
        <a href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noopener noreferrer" className="link">
          privacy policy
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        .
      </>,
    ],
  },
  {
    title: "What we don't do",
    body: ["We don't sell your details, and we don't add you to a mailing list you didn't ask for."],
  },
  {
    title: "Your choices",
    body: [
      <>
        You can ask us what we hold about you, to correct it, or to delete it. Write to{" "}
        <a href={mailto("Privacy request")} className="link break-all">
          {site.email}
        </a>{" "}
        and we will answer within 30 days.
      </>,
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageIntro heading="Privacy policy">
        <p>What we collect, why, and how to have it removed. Last updated {updated}.</p>
      </PageIntro>

      {sections.map((section, index) => (
        <section
          key={section.title}
          className={`shell grid gap-x-6 gap-y-6 py-14 md:grid-cols-12 md:py-20${index ? " border-t border-line" : ""}`}
        >
          <h2 className="t-display md:col-span-5">{section.title}</h2>
          <div className="space-y-5 md:col-span-7 md:max-w-[60ch]">
            {section.body.map((paragraph, i) => (
              <p key={i} className="t-lead">
                {paragraph}
              </p>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
