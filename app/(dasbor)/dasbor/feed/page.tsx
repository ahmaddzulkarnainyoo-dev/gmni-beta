import type { Metadata } from "next";
import { requirePermission } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { SuaraKader, type SuaraKaderPost } from "@/components/dasbor/SuaraKader";

export const metadata: Metadata = { title: "Suara Kader" };
export const dynamic = "force-dynamic";

export default async function FeedKaderPage() {
  const user = await requirePermission("artikel.buat");
  const posts = await prisma.postinganKader.findMany({ where: { status: "TERBIT", penulis: { statusAkun: "AKTIF", OR: [{ profilTersembunyi: false }, { id: user.id }] } }, orderBy: { createdAt: "desc" }, take: 30, select: { id: true, isi: true, gambarUrl: true, createdAt: true, penulis: { select: { username: true, namaLengkap: true, fotoProfil: true, daerahAsal: true } }, _count: { select: { reaksi: true, komentar: true } } } });
  const reactions = await prisma.reaksiPostingan.findMany({ where: { userId: user.id, postinganId: { in: posts.map((p) => p.id) } }, select: { postinganId: true } });
  const reacted = new Set(reactions.map((r) => r.postinganId));
  const data: SuaraKaderPost[] = posts.map((p) => ({ ...p, createdAt: p.createdAt.toISOString(), reaksiSaya: reacted.has(p.id) }));
  return <div className="mx-auto max-w-3xl"><div className="mb-6 border-b-2 border-hitam-900 pb-3"><p className="font-mono text-[11px] font-bold uppercase tracking-widest text-gmnimerah-600">Ruang gagasan kader</p><h1 className="mt-1 font-serif text-3xl font-extrabold text-hitam-900">Suara Kader</h1><p className="mt-2 text-sm text-hitam-500">Tempat berbagi pandangan, keresahan, dan gagasan pergerakan tanpa harus menulis artikel panjang.</p></div><SuaraKader awal={data} /></div>;
}
