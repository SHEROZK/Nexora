import { getProject } from "./projects";

/**
 * One page per thing people search for. Each needs a page file at app/(site)/services/<slug>. Plain data, no JSX, so tests can import it.
 *
 * Ground rules for editing:
 * - Market prices are other companies' published figures. Each names its source; re-check them all
 *   and move `PRICES_CHECKED` when you do.
 * - `startingPrice` is Nexora's own figure. While it is null nothing is shown. Never guess it.
 * - `proof` says what was really built, including what was not.
 */

/** The day every market price below was last read on its source page. */
export const PRICES_CHECKED = { iso: "2026-12-23", label: "23 December 2026" };

export interface MarketPrice {
  item: string;
  price: string;
  source: { label: string; href: string };
}

export interface Landing {
  slug: string;
  /** Short name for links and breadcrumbs. */
  name: string;
  /** The <title>, without the site name. */
  title: string;
  description: string;
  heading: { before: string; accent: string; after?: string };
  /** The direct answer to the search, first thing on the page. */
  answer: string;
  surface: "yellow" | "cobalt" | "paper";
  deliverables: string[];
  proof: string;
  evidence: string[];
  /** Nexora's own "from" price, e.g. "AED 1,000". Null until the owner sets one. */
  startingPrice: string | null;
  priceIntro: string;
  market: MarketPrice[];
  /** What moves a quote up or down. */
  costDrivers: string[];
  /** When something else is the better buy. */
  notFor: string;
  faq: { question: string; answer: string }[];
  /** The enquiry type preselected on the contact form (see TOPICS in ContactForm). */
  topic: string;
  whatsappText: string;
}

const source = {
  konfianz: { label: "Konfianz", href: "https://konfianz.com/website-design-cost-dubai/" },
  morrow: { label: "Made by Morrow", href: "https://madebymorrow.com/website-development-cost-dubai/" },
  cubic: { label: "CubicSofts", href: "https://cubicsofts.ae/blog/custom-crm-development-cost-in-dubai-uae/" },
  clave: { label: "Coding Clave", href: "https://codingclave.com/uae/crm-development-dubai" },
  luqma: { label: "Luqma POS", href: "https://luqmapos.com/" },
  csnexa: { label: "CSNexa", href: "https://csnexa.com/products/guides/best-pos-software-dubai-restaurants" },
  crankup: { label: "CrankUp", href: "https://www.crankup.ae/blog/whatsapp-chatbot-pricing-dubai.html" },
  maq: { label: "MAQ", href: "https://www.maquae.com/ai-automation/whatsapp-automation" },
};

const allLandings: Landing[] = [
  {
    slug: "website-design-dubai",
    name: "Website design",
    title: "Affordable website design in Dubai",
    description:
      "Business websites and online stores for small companies in Dubai, built by one developer. See live examples and what websites cost in the UAE.",
    heading: { before: "Affordable website design in ", accent: "Dubai" },
    answer:
      "Nexora designs and builds business websites and online stores for small and mid-sized companies in Dubai and across the UAE. You deal directly with the developer, and you agree to a written scope and price before any work starts.",
    surface: "yellow",
    deliverables: [
      "Company websites, landing pages and WooCommerce online stores",
      "Pages designed for phones first, with a WhatsApp button and an enquiry form",
      "Titles, descriptions, sitemap and structured data, so search engines can read the site",
      "WordPress when you want to edit it yourself, or a custom Next.js build when you need more",
    ],
    proof:
      "Ivy Tile is a tile retailer's online store with prices per square metre and a calculator that rounds an order up to whole boxes. Citadel Holdings and Vega Ventures are corporate websites. All three are live.",
    evidence: ["ivy-tile", "citadel-holdings", "vega-ventures"],
    startingPrice: null,
    priceIntro:
      "Agencies in Dubai publish prices from about AED 1,500 for a landing page to more than AED 100,000 for a large online store. A typical small business website is listed at AED 6,000 to 25,000.",
    market: [
      { item: "Landing page", price: "AED 2,000 to 8,000", source: source.konfianz },
      { item: "Landing page", price: "AED 5,500 to 10,000", source: source.morrow },
      { item: "Small business website", price: "AED 6,000 to 18,000", source: source.konfianz },
      { item: "Small business website, 5 to 10 pages", price: "AED 9,000 to 25,000", source: source.morrow },
      { item: "Online store", price: "AED 20,000 to 100,000+", source: source.morrow },
    ],
    costDrivers: [
      "The number of different page layouts, more than the number of pages",
      "Whether you supply the text and photographs",
      "Arabic as well as English",
      "Online payment, delivery rules and stock connections",
    ],
    notFor:
      "If you need a single page this week and are happy to write it yourself, a website builder subscription costs less than hiring anyone. Come back when you need something it cannot do.",
    faq: [
      {
        question: "How much does a website cost in Dubai?",
        answer:
          "Published agency prices for a small business website in Dubai mostly fall between AED 6,000 and 25,000, and landing pages start from about AED 1,500. Domain, hosting and VAT are often extra, so ask whether a quote includes them.",
      },
      {
        question: "Can I update the website myself?",
        answer:
          "Yes, if it is built on WordPress, which suits most company websites and stores. Say so at the start, because it affects how the pages are put together.",
      },
      {
        question: "Will my website appear on Google?",
        answer:
          "It will be built so Google can read and index it. Nobody can promise a position: ranking also depends on your competitors, your reviews and how many other websites mention you.",
      },
    ],
    topic: "frontend",
    whatsappText: "Hi, I would like a quote for a website.",
  },
  {
    slug: "business-automation-dubai",
    name: "Business automation",
    title: "Business automation services in Dubai",
    description:
      "Automation for small businesses in Dubai: reminders, documents, payroll files, reports and AI steps with a person in control. With UAE market prices.",
    heading: { before: "Business automation for companies in ", accent: "Dubai" },
    answer:
      "Business automation replaces work your staff repeat by hand, such as copying orders, chasing renewals or building the same report, with software that does it on its own. Nexora builds these automations for small and mid-sized businesses in Dubai and the UAE.",
    surface: "cobalt",
    deliverables: [
      "Reminders before licences, visas, contracts and cheques fall due",
      "Data moved between your systems without retyping",
      "Documents, payslips and reports produced from records you already keep",
      "AI steps for reading documents or drafting text, checked by a person where a mistake would matter",
    ],
    proof:
      "Daftar, now in pilot, tracks document expiry and post-dated cheques and produces WPS salary files and payslips. Food For Less prints receipts automatically, with retries when the printer fails.",
    evidence: ["daftar-a-complete-management-system", "food-for-less", "video-director"],
    startingPrice: null,
    priceIntro:
      "Agencies in Dubai publish prices from about AED 1,500 to set up a simple WhatsApp flow to AED 15,000 for a custom AI agent. Most also charge a monthly fee.",
    market: [
      { item: "Basic WhatsApp flow, setup", price: "AED 1,500 to 3,000", source: source.crankup },
      { item: "One connected workflow", price: "From AED 3,500", source: source.maq },
      { item: "AI chatbot or agent, setup", price: "From AED 7,500", source: source.maq },
      { item: "Custom AI agent, setup", price: "AED 8,000 to 15,000", source: source.crankup },
      { item: "Managed WhatsApp automation", price: "From AED 4,500 a month", source: source.maq },
    ],
    costDrivers: [
      "How many systems have to talk to each other, and whether they have an API",
      "How many exceptions the process has",
      "Message and AI usage fees, which the provider charges separately",
      "Whether a person has to approve a step",
    ],
    notFor:
      "If the task takes a few minutes a week, or the process still changes every month, leave it manual. Automating an unsettled process means paying to build it twice.",
    faq: [
      {
        question: "Which business tasks should I automate first?",
        answer:
          "Start with one that happens often, follows the same steps each time and costs money when someone forgets. Document renewals, cheque dates, payment reminders and daily sales reports are common first choices.",
      },
      {
        question: "Can you automate WhatsApp for my business?",
        answer:
          "Yes, through the official WhatsApp Business Platform. It needs a verified business account, and Meta charges its own message fees on top of the build.",
      },
      {
        question: "Do I have to replace the software I use now?",
        answer:
          "Usually not. If your current software has an API or can export its data, the automation can work alongside it.",
      },
    ],
    topic: "automation",
    whatsappText: "Hi, I would like to automate some work in my business.",
  },
  {
    slug: "crm-development-dubai",
    name: "CRM development",
    title: "Custom CRM development in Dubai",
    description:
      "A CRM built around how your team sells, for small businesses in Dubai. Compare custom and subscription CRM costs in the UAE before you decide.",
    heading: { before: "Custom CRM development in ", accent: "Dubai" },
    answer:
      "A custom CRM keeps your customers, enquiries and follow-ups in one system built around how your team already works. Nexora builds them for small and mid-sized businesses in Dubai, and agrees the scope and price with you in writing before any work starts.",
    surface: "paper",
    deliverables: [
      "Customer records with every enquiry, order, note and document in one place",
      "A sales pipeline with your stages, owners and follow-up dates",
      "Access by role, so staff see only what their job needs",
      "Import from your spreadsheets, with duplicates flagged for you to decide",
    ],
    proof:
      "There is no standalone CRM case study on this site yet. The closest work is Food For Less, where Telegram accounts, phone numbers and website sign-ins resolve to one customer record, and VentureWorld, a private pre-launch marketplace that matches business listings with investors.",
    evidence: ["food-for-less", "ventureworld"],
    startingPrice: null,
    priceIntro:
      "Companies in Dubai publish prices from about AED 10,000 for a starter custom CRM to more than AED 100,000 for a large one. A subscription CRM is listed at AED 150 to 550 per user each month.",
    market: [
      { item: "Starter custom CRM", price: "AED 10,000 to 40,000", source: source.cubic },
      { item: "Custom CRM", price: "AED 12,500 to 88,000", source: source.clave },
      { item: "Custom CRM with automation", price: "AED 45,000 to 100,000", source: source.cubic },
      { item: "Subscription CRM", price: "AED 150 to 550 per user, monthly", source: source.cubic },
    ],
    costDrivers: [
      "The number of pipelines and approval steps",
      "Connections to WhatsApp, email, accounting or a website",
      "How clean your existing customer data is",
      "Arabic and English screens",
    ],
    notFor:
      "If you have two or three salespeople and a simple pipeline, start with a subscription CRM. Custom makes sense when you pay for many users, or when your process does not fit the product.",
    faq: [
      {
        question: "How much does a custom CRM cost in Dubai?",
        answer:
          "Published prices for a starter custom CRM in Dubai run from about AED 10,000 to 40,000. Larger systems with automation and several integrations are listed at AED 45,000 to 100,000 or more. Hosting and support are usually charged separately.",
      },
      {
        question: "Is a custom CRM cheaper than a subscription?",
        answer:
          "It depends on the number of users. At AED 150 to 550 per user each month, ten users cost AED 18,000 to 66,000 a year, so a custom build can pay for itself. For two or three users, a subscription is usually cheaper.",
      },
      {
        question: "Can you move our customers over from Excel?",
        answer:
          "Yes. The spreadsheet is checked first, and possible duplicates are listed for you to decide on before anything is imported.",
      },
    ],
    topic: "product",
    whatsappText: "Hi, I would like to talk about a CRM for my business.",
  },
  {
    slug: "restaurant-management-system",
    name: "Restaurant management system",
    title: "Restaurant management system in Dubai, UAE",
    description:
      "Online ordering, kitchen, drivers, payments and back office in one restaurant system. See one running live, and what restaurant software costs in the UAE.",
    heading: { before: "A restaurant management system for the ", accent: "UAE" },
    answer:
      "A restaurant management system joins ordering, the kitchen, delivery, payments and the back office, so every part agrees on the order and the money. Nexora builds these systems for restaurants in Dubai and the UAE, around the way each kitchen already works.",
    surface: "yellow",
    deliverables: [
      "Your own ordering website, for delivery or pickup, now or scheduled",
      "Kitchen and driver screens that show only the next allowed step",
      "Payments, refunds and cash recorded in a ledger that cannot be quietly edited",
      "Receipt printing, staff roles, customer accounts and driver pay",
    ],
    proof:
      "Food For Less is live at food-for-less.com. One backend runs its website, Telegram Mini App, kitchen, drivers and till. Sheroze Khan is one of its two developers. Daftar, now in pilot, handles payroll, cheques and licence renewals beside an existing POS.",
    evidence: ["food-for-less", "daftar-a-complete-management-system", "ai-menu-integrator"],
    startingPrice: null,
    priceIntro:
      "In the UAE, a restaurant POS subscription is listed from AED 149 per branch each month. A custom system for a single outlet is listed at AED 15,000 to 25,000 as a one-time cost.",
    market: [
      { item: "POS subscription", price: "From AED 149 per branch, monthly", source: source.luqma },
      { item: "Cloud POS, single outlet", price: "AED 300 to 500 a month", source: source.csnexa },
      { item: "Custom system, single quick-service outlet", price: "AED 15,000 to 25,000", source: source.csnexa },
      { item: "Custom system, several casual outlets", price: "AED 30,000 to 60,000", source: source.csnexa },
    ],
    costDrivers: [
      "Which parts you need: ordering, kitchen, delivery, finance or all of them",
      "The number of branches",
      "Printers, tills and payment terminals to connect",
      "Whether you keep your current POS",
    ],
    notFor:
      "If you only need to take payments and print receipts at one counter, buy a POS subscription. A custom system earns its cost when you want your own online ordering, your own drivers, or a workflow the POS cannot follow.",
    faq: [
      {
        question: "How much does a restaurant management system cost in the UAE?",
        answer:
          "Subscriptions are listed from AED 149 per branch each month. Custom systems are listed from about AED 15,000 for one outlet to AED 60,000 for several casual outlets, paid once. Hardware such as tablets and printers is extra.",
      },
      {
        question: "Can I take orders on my own website instead of delivery apps?",
        answer:
          "Yes. Food For Less takes orders on its own website and a Telegram Mini App. You then handle delivery yourself, so the system also needs driver screens and delivery pricing.",
      },
      {
        question: "Can I keep my current POS?",
        answer:
          "Often, yes. Daftar is designed to work beside a restaurant's POS and covers the office side: payroll, cheques, supplier bills and licence renewals.",
      },
    ],
    topic: "product",
    whatsappText: "Hi, I would like to talk about a system for my restaurant.",
  },
  {
    slug: "custom-software-development-dubai",
    name: "Custom software",
    title: "Custom software development in Dubai",
    description:
      "Management systems, customer portals and web and mobile apps for small businesses in Dubai, built by one developer. With UAE market prices.",
    heading: { before: "Custom software development in ", accent: "Dubai" },
    answer:
      "Nexora builds custom software for small and mid-sized businesses in Dubai and the UAE: management systems, customer portals, dashboards, and web and mobile apps. One developer takes it from the screens to the database, and the scope and price are agreed in writing first.",
    surface: "cobalt",
    deliverables: [
      "Management systems for staff, payroll, documents, stock or bookings",
      "Customer and supplier portals with separate access for each role",
      "Web apps, and phone apps for iPhone and Android",
      "Connections to payments, maps, messaging and accounting software",
    ],
    proof:
      "Daftar is a back-office system with a web portal and a phone app, now in pilot. PG India joins a property marketplace to the software owners use to run the building; it is in development. Spazio shows customers a tile on their own floor, and is live.",
    evidence: ["daftar-a-complete-management-system", "pg-india", "spazio"],
    startingPrice: null,
    priceIntro:
      "Companies in Dubai publish prices from about AED 12,500 for a small internal tool to AED 245,000 for a large platform. The range is wide because the word software covers both.",
    market: [
      { item: "Internal app, portal or AI tool", price: "From AED 12,500", source: source.maq },
      { item: "Custom software, portal or SaaS", price: "AED 24,500 to 245,000", source: source.clave },
      { item: "Custom web app or platform", price: "AED 37,000 to 150,000+", source: source.morrow },
    ],
    costDrivers: [
      "The number of roles, and what each may see and do",
      "Whether you need a phone app as well as a website",
      "Other systems it has to connect to",
      "How much old data has to be moved in",
    ],
    notFor:
      "If an existing product does nearly everything you need, buy it and change your process slightly. Custom software is for the part of your business that is different.",
    faq: [
      {
        question: "How much does custom software cost in Dubai?",
        answer:
          "Published prices start at about AED 12,500 for a small internal tool. Web apps and portals are mostly listed between AED 24,500 and 150,000. The number of user roles and connected systems moves the price most.",
      },
      {
        question: "Can we start small?",
        answer:
          "Yes, and it is the best way to control cost. The first version covers the one workflow that hurts most, and you decide on the next part after using it.",
      },
      {
        question: "Who will work on my project?",
        answer:
          "Sheroze Khan, Nexora's founder. The person you message is the person who designs and builds the software, so there is no sales team or account manager in between.",
      },
    ],
    topic: "product",
    whatsappText: "Hi, I would like to talk about custom software for my business.",
  },
];

/** Evidence links only point at projects that are currently on the site. */
export const landings: Landing[] = allLandings.map((landing) => ({
  ...landing,
  evidence: landing.evidence.filter((slug) => getProject(slug)),
}));

export const landingPath = (slug: string) => `/services/${slug}`;

/** Fails the build when a page file names a service that is not in the list. */
export function requireLanding(slug: string): Landing {
  const landing = landings.find((item) => item.slug === slug);
  if (!landing) throw new Error(`No service page content for "${slug}"`);
  return landing;
}

/** The service pages that name a project as evidence, for the links on its case study. */
export const landingsFor = (projectSlug: string) => landings.filter((landing) => landing.evidence.includes(projectSlug));
