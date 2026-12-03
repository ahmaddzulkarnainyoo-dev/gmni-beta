import type { SessionUser } from "@/lib/session";

export function bolehKelolaKomunitas(user: SessionUser): boolean {
  return user.permissions.includes("komunitas.kelola");
}
