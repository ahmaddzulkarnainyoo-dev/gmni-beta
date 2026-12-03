import "server-only";
import { getActiveSessionUser } from "@/lib/session";

export async function getRadarAccess() {
  const user = await getActiveSessionUser();
  if (!user) return { user: null, status: 401 as const };

  return { user, status: 200 as const };
}