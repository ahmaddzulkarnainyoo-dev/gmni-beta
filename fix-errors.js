const fs = require('fs');

// 1. Fix FormArtikel.tsx
let p = 'f:\\gmni web\\components\\dasbor\\FormArtikel.tsx';
let c = fs.readFileSync(p, 'utf8');

// Replace semua nama 'unggahGambarUtama' -> 'unggahCoverArtikel'
c = c.replace(/unggahGambarUtama/g, 'unggahCoverArtikel');

// Tambah gambarUtama ke DataArtikelEdit type
const oldType = '  namaTampilanKustom: string | null;\n  status: StatusArtikel;';
const newType = '  namaTampilanKustom: string | null;\n  gambarUtama: string | null;\n  status: StatusArtikel;';
if (c.includes(oldType)) {
  c = c.replace(oldType, newType);
  console.log('FormArtikel: type DataArtikelEdit ditambahi gambarUtama');
} else {
  console.log('FormArtikel: PERINGATAN type pattern tidak ditemukan');
}
fs.writeFileSync(p, c);
console.log('FormArtikel: selesai');

// 2. Fix page.tsx e.target
p = 'f:\\gmni web\\app\\(publik)\\artikel\\[slug]\\page.tsx';
c = fs.readFileSync(p, 'utf8');
const oldErr = 'e.target.className = "hidden";';
const newErr = '(e.target as HTMLImageElement).className = "hidden";';
if (c.includes(oldErr)) {
  c = c.replace(oldErr, newErr);
  fs.writeFileSync(p, c);
  console.log('page.tsx: e.target diperbaiki');
} else {
  console.log('page.tsx: PERINGATAN pattern e.target tidak ditemukan');
}

// 3. Fix KartuArtikel.tsx import useState
p = 'f:\\gmni web\\components\\ui\\KartuArtikel.tsx';
c = fs.readFileSync(p, 'utf8');
if (!c.includes('useState')) {
  c = c.replace('import Image from "next/image";', 'import { useState } from "react";\nimport Image from "next/image";');
  fs.writeFileSync(p, c);
  console.log('KartuArtikel: useState ditambahkan');
} else {
  console.log('KartuArtikel: useState sudah ada');
}

console.log('SEMUA PERBAIKAN SELESAI');
