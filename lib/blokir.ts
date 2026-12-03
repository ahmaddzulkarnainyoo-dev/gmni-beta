import { prisma } from "@/lib/prisma";

export async function apakahSalingDiblokir(
  userIdA: string,
  userIdB: string,
): Promise<boolean> {
  if (userIdA === userIdB) return false;
  const relasi = await prisma.blokirKader.findFirst({
    where: {
      OR: [
        { pemblokirId: userIdA, diblokirId: userIdB },
        { pemblokirId: userIdB, diblokirId: userIdA },
      ],
    },
    select: { id: true },
  });
  return relasi !== null;
}

export async function ambilIdKaderTerblokir(userId: string): Promise<string[]> {
  const relasi = await prisma.blokirKader.findMany({
    where: {
      OR: [{ pemblokirId: userId }, { diblokirId: userId }],
    },
    select: { pemblokirId: true, diblokirId: true },
  });
  return relasi.map((item) =>
    item.pemblokirId === userId ? item.diblokirId : item.pemblokirId,
  );
}
