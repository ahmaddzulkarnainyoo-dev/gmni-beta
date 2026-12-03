export function validasiAksesCron(request: Request): boolean {
  const secretBenar = process.env.CRON_SECRET ?? "";
  if (!secretBenar) return false;

  if (request.headers.get("authorization") === `Bearer ${secretBenar}`) return true;
  if (request.headers.get("x-cron-secret") === secretBenar) return true;

  const url = new URL(request.url);
  return url.searchParams.get("secret") === secretBenar;
}
