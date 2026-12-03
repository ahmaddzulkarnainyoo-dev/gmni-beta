import Link from "next/link";
import Image from "next/image";

/**
 * Kerangka halaman autentikasi: fokus, minim gangguan visual. */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="grid min-h-screen place-items-center bg-kertas-150 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Image
            src="/logo.png"
            alt="Logo Gerakan Mahasiswa Nasional Indonesia"
            width={88}
            height={88}
            priority
            className="mx-auto h-16 w-16 object-contain"
          />
          <Link
            href="/"
            className="mt-3 inline-block font-serif text-2xl font-extrabold text-hitam-900"
          >
            info{" "}
            <span className="italic text-gmnimerah-500">Marhaen</span>
          </Link>
        </div>
        <div className="border-4 border-hitam-900 bg-white p-6 md:p-8">
          {children}
        </div>
        <p className="mt-4 text-center font-mono text-[11px] uppercase tracking-widest text-hitam-400">
          Hanya kader terverifikasi yang dapat masuk.
        </p>
      </div>
    </main>
  );
}
