import "server-only";
import { getActiveSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function getRadarAccess() {
  const user = await getActiveSessionUser();
  if (!user) return { user: null, status: 401 as const };

  const permission = await prisma.rolePermission.findFirst({
    where: {
      roleId: user.roleId,
      permission: { kode: "radar.gunakan" },
    },
    select: { roleId: true },
  });
  if (!permission) return { user: null, status: 403 as const };
  return { user, status: 200 as const };
}