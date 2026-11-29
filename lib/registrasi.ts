export type DataRegistrasi = {
  namaLengkap: string;
  nim: string;
  username: string;
  email: string;
  password: string;
  cabangDpc: string;
  komisariat: string;
};

export function normalisasiRegistrasi(data: DataRegistrasi): DataRegistrasi {
  return {
    ...data,
    namaLengkap: data.namaLengkap.trim(),
    nim: data.nim.trim().toUpperCase(),
    username: data.username.trim().toLowerCase(),
    email: data.email.trim().toLowerCase(),
    cabangDpc: data.cabangDpc.trim(),
    komisariat: data.komisariat.trim(),
  };
}

export function validasiRegistrasi(data: DataRegistrasi): string | null {
  const nilai = normalisasiRegistrasi(data);
  if (!nilai.namaLengkap || !nilai.nim || !nilai.username || !nilai.email || !nilai.password || !nilai.cabangDpc || !nilai.komisariat) {
    return "Data pendaftaran tidak lengkap. Isi seluruh kolom.";
  }
  if (nilai.namaLengkap.length < 3 || nilai.namaLengkap.length > 100) return "Nama lengkap 3-100 karakter.";
  if (!/^[A-Z0-9]{5,20}$/.test(nilai.nim)) return "NIM 5-20 karakter, hanya huruf dan angka.";
  if (!/^[a-z0-9_.]{3,24}$/.test(nilai.username)) return "Username hanya boleh huruf, angka, titik, garis bawah (3-24 karakter).";
  if (!/^([^\s@]+)@([^\s@]+)\.([^\s@]+)$/.test(nilai.email)) return "Format email tidak valid.";
  if (nilai.password.length < 12) return "Sandi minimal 12 karakter demi keamanan kader.";
  if (nilai.cabangDpc.length < 3 || nilai.cabangDpc.length > 100) return "Cabang (DPC) 3-100 karakter.";
  if (nilai.komisariat.length < 3 || nilai.komisariat.length > 120) return "Komisariat 3-120 karakter.";
  return null;
}
