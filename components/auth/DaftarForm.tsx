import { FormRegistrasiKader } from "@/components/auth/FormRegistrasiKader";

/** Mode registrasi dengan token undangan yang sudah divalidasi server. */
export function DaftarForm({ token, pengundang }: { token: string; pengundang: string }) {
  return <FormRegistrasiKader token={token} pengundang={pengundang} />;
}
