import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { site, whatsapp } from "@/config/site";
import { landingPath, landings, PRICES_CHECKED, requireLanding } from "@/content/landings";
import { getProject } from "@/content/projects";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageIntro } from "@/components/ui/PageIntro";
import { Shot } from "@/components/ui/Shot";
import { breadcrumbSchema, faqSchema, landingSchema, pageMetadata } from "@/lib/seo";

const SECTION = "shell grid gap-x-6 gap-y-10 border-t border-line py-[var(--spacing-section)] md:grid-cols-12";

/** Metadata for one service page. */
export function landingMetadata(slug: string): Metadata {
  const landing = requireLanding(slug);
  return pageMetadata({ title: landing.title, description: landing.description, path: landingPath(slug) });
}

/**
 * One service page. Each address has its own small page file rather than a [slug] route: with Cache
 * Components a dynamic route streams its text in a hidden block that needs JavaScript to appear, and
 * crawlers that do not run JavaScript are who these pages are for.
 */
export function ServiceLanding({ slug }: { slug: string }) {
  const landing = requireLanding(slug);
  const path = landingPath(landing.slug);
  const evidence = landing.evidence.flatMap((slug) => getProject(slug) ?? []);
  const shown = evidence.find((project) => project.images.length > 0);
  const shot = shown?.images[0];

  return (
    <>
      <JsonLd data={landingSchema(landing)} />
      <JsonLd data={faqSchema(landing.faq, path)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Services", path: "/services" },
          { name: landing.name, path },
        ])}
      />

      <PageIntro
        surface={landing.surface}
        heading={
          <>
            {landing.heading.before}
            <em className="accent">{landing.heading.accent}</em>
            {landing.heading.after}
          </>
        }
      >
        <p>{landing.answer}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={whatsapp(landing.whatsappText)} target="_blank" rel="noopener noreferrer" className="btn btn-primary" data-icon="lead">
            <FaWhatsapp aria-hidden="true" />
            Ask for a price
            <span className="sr-only">(opens WhatsApp)</span>
          </a>
          <Link href={`/contact?topic=${landing.topic}`} className="btn btn-ghost">
            Send a brief
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </PageIntro>

      <section className="shell grid gap-x-6 gap-y-10 py-[var(--spacing-section)] md:grid-cols-12">
        <h2 className="t-display md:col-span-5">What you get</h2>
        <ul className="border-t border-line md:col-span-6 md:col-start-7">
          {landing.deliverables.map((item) => (
            <li key={item} className="t-body-lg border-b border-line py-5">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className={SECTION}>
        <div className="md:col-span-5">
          <h2 className="t-display">Work you can check</h2>
          <p className="t-body-lg mt-6 max-w-[48ch] text-fg-2">{landing.proof}</p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
            {evidence.map((project) => (
              <li key={project.slug}>
                <Link href={`/work/${project.slug}`} className="link inline-flex items-center gap-1.5">
                  {project.title}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {shot ? (
          <figure className="md:col-span-6 md:col-start-7">
            <Shot image={shot} sizes="(min-width: 768px) 50vw, 100vw" />
            <figcaption className="mt-4 text-[0.9375rem] text-fg-2">
              {shown.title}: {shot.caption}
            </figcaption>
          </figure>
        ) : null}
      </section>

      <section id="price" className={SECTION}>
        <div className="md:col-span-5">
          <h2 className="t-display">What it costs in the UAE</h2>
          <p className="t-body-lg mt-6 max-w-[48ch] text-fg-2">{landing.priceIntro}</p>
          {landing.startingPrice ? (
            <p className="t-lead mt-6">
              {site.name} starts from {landing.startingPrice}.
            </p>
          ) : null}
        </div>
        <div className="md:col-span-6 md:col-start-7">
          <table className="w-full border-t border-line text-left">
            <caption className="sr-only">Prices published by other companies in the UAE</caption>
            <thead>
              <tr className="border-b border-line text-[0.875rem] text-fg-2">
                <th scope="col" className="py-3 pr-4 font-medium">
                  Item
                </th>
                <th scope="col" className="py-3 pr-4 font-medium">
                  Published price
                </th>
                <th scope="col" className="py-3 font-medium">
                  Source
                </th>
              </tr>
            </thead>
            <tbody>
              {landing.market.map((row) => (
                <tr key={row.item + row.source.label} className="border-b border-line align-top">
                  <th scope="row" className="py-4 pr-4 font-normal">
                    {row.item}
                  </th>
                  <td className="py-4 pr-4 font-semibold tabular-nums">{row.price}</td>
                  <td className="py-4 text-[0.9375rem]">
                    <a href={row.source.href} target="_blank" rel="noopener noreferrer nofollow" className="link">
                      {row.source.label}
                      <ArrowUpRight className="ml-1 inline size-3.5" aria-hidden="true" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 max-w-[56ch] text-[0.9375rem] text-fg-2">
            These are other companies&rsquo; list prices, not {site.name}&rsquo;s, read on{" "}
            <time dateTime={PRICES_CHECKED.iso}>{PRICES_CHECKED.label}</time>. Check each source for what is included.
          </p>
        </div>
      </section>

      <section className={SECTION}>
        <h2 className="t-display md:col-span-5">What changes the price</h2>
        <div className="md:col-span-6 md:col-start-7">
          <ul className="border-t border-line">
            {landing.costDrivers.map((item) => (
              <li key={item} className="t-body-lg border-b border-line py-5">
                {item}
              </li>
            ))}
          </ul>
          <h3 className="t-lead mt-10">When not to hire me for this</h3>
          <p className="mt-2 max-w-[56ch] text-fg-2">{landing.notFor}</p>
        </div>
      </section>

      <section className={SECTION}>
        <h2 className="t-display md:col-span-5">Common questions</h2>
        <dl className="border-t border-line md:col-span-6 md:col-start-7">
          {landing.faq.map((item) => (
            <div key={item.question} className="border-b border-line py-6">
              <dt className="t-lead">{item.question}</dt>
              <dd className="mt-2 max-w-[56ch] text-fg-2">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav aria-label="Other services" className={SECTION}>
        <h2 className="t-display md:col-span-5">Other services</h2>
        <ul className="border-t border-line md:col-span-6 md:col-start-7">
          {landings
            .filter((other) => other.slug !== landing.slug)
            .map((other) => (
              <li key={other.slug} className="border-b border-line">
                <Link href={landingPath(other.slug)} className="t-lead link-quiet flex items-center justify-between gap-4 py-5">
                  {other.name}
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </>
  );
}
