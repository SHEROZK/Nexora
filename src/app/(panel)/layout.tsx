import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

/** The site panel keeps the header and footer it has always had. */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Footer />
    </>
  );
}
