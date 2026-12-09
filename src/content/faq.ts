/**
 * Questions a prospect asks first, answered plainly. Rendered on /services, emitted as FAQPage
 * JSON-LD and listed in /llms.txt. Every answer was checked against facts stated elsewhere on the
 * site; do not add numbers or claims without a source. Plain data, no JSX, so tests can import it.
 */

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const faq: FaqItem[] = [
  {
    id: "what",
    question: "What does Nexora do?",
    answer:
      "Nexora is a full-stack development and AI engineering practice in Dubai. It builds web applications, back-office systems and client websites, the backend and database behind them, and the AI features inside them, for restaurants and other small and mid-sized businesses in the UAE and remotely.",
  },
  {
    id: "who",
    question: "Who does the work?",
    answer:
      "Sheroze Khan, Nexora's founder and developer. There is no sales layer: the person you message on WhatsApp is the person who designs and builds the software.",
  },
  {
    id: "where",
    question: "Where is Nexora based, and does it work remotely?",
    answer:
      "Nexora is based in Dubai, UAE (GST, UTC+4) and works remotely by default. Conversations happen over WhatsApp, email or a short call.",
  },
  {
    id: "services",
    question: "What kinds of projects does Nexora take on?",
    answer:
      "Six kinds: full-stack product development, AI applications and integration, backend and API engineering, AI automation and generative workflows, interface and creative frontend, and technical architecture and integration. Each is described on the Services page alongside a project where it was done.",
  },
  {
    id: "pricing",
    question: "How does pricing work?",
    answer:
      "There are no packages and no price list. You describe the problem, Nexora asks what it needs to know, and you receive a written scope: what would be built, in what order, what is being assumed, and a figure for it. Nothing starts before you have agreed to that page.",
  },
  {
    id: "stack",
    question: "Which technologies does Nexora use?",
    answer:
      "Mostly TypeScript with Next.js and React on the web, Expo with React Native for phone apps, Python with FastAPI for services and pipelines, PostgreSQL with Supabase or SQLite for data, and WordPress with WooCommerce for client stores. AI features call language-model APIs from Nexora's own server code, with structured output and validation.",
  },
  {
    id: "einvoicing",
    question: "Does Nexora help with UAE e-invoicing?",
    answer:
      "Yes, on the technical side: readiness checks of invoice exports, fixing invoice data at the source, and connecting an existing accounting system to an accredited service provider. Nexora is not an Accredited Service Provider and does not give tax advice.",
  },
  {
    id: "start",
    question: "How do I start a project?",
    answer:
      "Message Nexora on WhatsApp or use the contact form. Say what the business does, what exists today, what is stuck or missing, and any date that matters.",
  },
];
