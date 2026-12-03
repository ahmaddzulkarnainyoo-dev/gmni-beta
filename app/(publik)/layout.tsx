import { SiteFooter } from "@/components/publik/SiteFooter";
import { SiteHeader } from "@/components/publik/SiteHeader";
import { TransisiHalamanPublik } from "@/components/publik/TransisiHalamanPublik";

export default function PublikLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="flex-1">
        <TransisiHalamanPublik>{children}</TransisiHalamanPublik>
      </main>
      <SiteFooter />
    </>
  );
}