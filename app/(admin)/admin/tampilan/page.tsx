import type { Metadata } from "next";
import { requirePermission } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { KickerLabel } from "@/components/ui/KickerLabel";
import { PanelTampilanSitus } from "@/components/admin/PanelTampilanSitus";

export const metadata: Metadata = { title: "Tampilan & Branding" };
export const dynamic = "force-dynamic";

export default async function HalamanTampilan() {
  await requirePermission("role.kelola");

  let cfg: Awaited<ReturnType<typeof prisma.pengaturanSitus.findUnique>> = null;
  try {
    cfg = await prisma.pengaturanSitus.findUnique({ where: { id: "utama" } });
  } catch {
    cfg = null;
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="border-b-2 border-hitam-900 pb-3">
        <KickerLabel>Tampilan &amp; Branding</KickerLabel>
        <h1 className="mt-1 font-serif text-2xl font-extrabold text-hitam-900 md:text-3xl">
          Tampilan Situs
        </h1>
        <p className="mt-1 text-sm text-hitam-500">
          Atur identitas visual situs: logo, favicon, dan warna tema. Perubahan
          tercatat di log audit.
        </p>
      </div>

      <section aria-label="Pengaturan tampilan" className="mt-6">
        <PanelTampilanSitus
          awal={{
            namaSitus: cfg?.namaSitus ?? "info Marhaen",
            tagline: cfg?.tagline ?? null,
            emailKontak: cfg?.emailKontak ?? null,
            waKontak: cfg?.waKontak ?? null,
            maintenanceMode: cfg?.maintenanceMode ?? false,
            maintenancePesan: cfg?.maintenancePesan ?? null,
            logoUrl: cfg?.logoUrl ?? null,
            faviconUrl: cfg?.faviconUrl ?? null,
            warnaPrima: cfg?.warnaPrima ?? null,
            warnaAksen: cfg?.warnaAksen ?? null,
            dariDb: cfg !== null,
          }}
        />
      </section>
    </div>
  );
}