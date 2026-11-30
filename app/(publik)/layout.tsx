import { AnimatePresence, motion } from "framer-motion";
import { SiteFooter } from "@/components/publik/SiteFooter";
import { SiteHeader } from "@/components/publik/SiteHeader";

export default function PublikLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="flex-1">
        <AnimatePresence mode="popLayout">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            key={window.location.pathname}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
      <SiteFooter />
    </>
  );
}