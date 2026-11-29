import { FormRegistrasiKader } from "@/components/auth/FormRegistrasiKader";

/** Mode registrasi terbuka; akun dibuat PENDING sampai diverifikasi redaksi. */
export function FormPendaftaranPublik({ tokenTidakSah }: { tokenTidakSah: boolean }) {
  return <FormRegistrasiKader tokenTidakSah={tokenTidakSah} />;
}
