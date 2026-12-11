"use client";

import { useState } from "react";

const STEPS = [
  { number: "01", label: "Isu", title: "Mulai dari pertanyaan", copy: "Masukkan isu yang sedang ingin kamu pahami—bukan kesimpulan yang sudah jadi." },
  { number: "02", label: "Sumber", title: "Baca lintas pemberitaan", copy: "Radar mengumpulkan dan merapikan artikel agar pola tidak ditentukan oleh satu suara." },
  { number: "03", label: "Cluster", title: "Temukan keluarga narasi", copy: "Artikel dikelompokkan berdasarkan topik, aktor, bahasa, dan arah pembingkaiannya." },
  { number: "04", label: "Dalami", title: "Kembali ke buktinya", copy: "Buka kutipan, timeline, dan jaringan narasi untuk menguji pembacaanmu sendiri." },
] as const;

export function RadarIntro({ onStart }: { onStart: () => void }) {
  const [activeStep, setActiveStep] = useState(0);
  const step = STEPS[activeStep];

  return (
    <main className="radar-intro min-h-[calc(100vh-5rem)] overflow-hidden bg-[#11100f] text-[#f2ebdd]">
      <div className="radar-intro-noise" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <header className="flex items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="radar-mark" aria-hidden="true">✦</span><div><p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#c49a55]">Info Marhaen</p><p className="mt-1 font-serif text-sm text-[#c6bba8]">Ruang kajian media</p></div></div><span className="rounded-full border border-[#f2ebdd]/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#c6bba8]">Radar / 01</span></header>
        <section className="grid items-center gap-12 pb-12 pt-16 lg:grid-cols-[minmax(0,0.9fr)_minmax(28rem,1.1fr)] lg:pb-20 lg:pt-24">
          <div className="relative z-10"><p className="mb-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.24em] text-[#c49a55]"><span className="h-px w-10 bg-[#c49a55]" />Radar Narasi</p><h1 className="max-w-2xl font-serif text-5xl font-semibold leading-[0.98] tracking-[-0.04em] text-[#f2ebdd] sm:text-7xl">Lihat bagaimana sebuah isu <em className="text-[#c49a55]">dibentuk.</em></h1><p className="mt-7 max-w-xl text-base leading-8 text-[#c6bba8] sm:text-lg">Sebuah ruang untuk membaca pola pemberitaan dengan lebih tenang: dari satu pertanyaan, menuju banyak sumber, lalu kembali pada bukti.</p><div className="mt-9 flex flex-wrap items-center gap-4"><button type="button" onClick={onStart} className="radar-primary-button min-h-12 rounded-full bg-[#f2ebdd] px-6 font-semibold text-[#11100f] transition hover:bg-[#c49a55] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2ebdd]">Mulai analisis <span aria-hidden="true" className="ml-2">↗</span></button><a href="#cara-kerja" className="min-h-12 rounded-full border border-[#f2ebdd]/25 px-5 py-3 text-sm text-[#c6bba8] transition hover:border-[#c49a55] hover:text-[#f2ebdd]">Lihat cara kerja</a></div><p className="mt-6 max-w-md font-mono text-[10px] leading-5 tracking-wide text-[#8b8174]">Bukan alat untuk memvonis media. Alat untuk membaca lebih kritis.</p></div>
          <div className="radar-funnel relative mx-auto aspect-square w-full max-w-[38rem]" aria-label="Animasi alur Radar Narasi" role="img"><div className="radar-orbit radar-orbit-one" /><div className="radar-orbit radar-orbit-two" /><div className="radar-funnel-core"><span>ISU</span><strong>→</strong><span>BUKTI</span></div><div className="radar-node radar-node-a">KABAR</div><div className="radar-node radar-node-b">KUTIPAN</div><div className="radar-node radar-node-c">AKTOR</div><div className="radar-node radar-node-d">POLA</div><div className="radar-funnel-line radar-line-a" /><div className="radar-funnel-line radar-line-b" /><div className="radar-funnel-line radar-line-c" /><p className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.24em] text-[#8b8174]">signal / context / evidence</p></div>
        </section>
        <section id="cara-kerja" className="border-t border-[#f2ebdd]/15 py-12 lg:py-16"><div className="grid gap-10 lg:grid-cols-[0.72fr_1.28fr]"><div><p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#c49a55]">Cara kerja</p><h2 className="mt-4 max-w-sm font-serif text-3xl leading-tight sm:text-4xl">Dari kecil ke lebar, lalu kembali ke detail.</h2></div><div><div className="grid grid-cols-2 border-l border-t border-[#f2ebdd]/15 sm:grid-cols-4">{STEPS.map((item, index) => <button key={item.number} type="button" onClick={() => setActiveStep(index)} className={`min-h-32 border-b border-r border-[#f2ebdd]/15 p-4 text-left transition sm:min-h-36 ${activeStep === index ? "bg-[#c49a55] text-[#11100f]" : "text-[#c6bba8] hover:bg-[#f2ebdd]/5"}`}><span className="font-mono text-[10px] opacity-70">{item.number}</span><span className="mt-5 block font-serif text-lg">{item.label}</span></button>)}</div><div className="mt-6 border-l-2 border-[#c49a55] pl-5"><p className="font-serif text-2xl text-[#f2ebdd]">{step.title}</p><p className="mt-2 max-w-xl text-sm leading-7 text-[#c6bba8]">{step.copy}</p></div></div></div></section>
        <footer className="flex flex-col gap-3 border-t border-[#f2ebdd]/15 pt-5 text-[10px] text-[#8b8174] sm:flex-row sm:items-center sm:justify-between"><span className="font-mono uppercase tracking-[0.18em]">Metode transparan · keputusan tetap di tanganmu</span><span>Radar Narasi / Info Marhaen</span></footer>
      </div>
    </main>
  );
}
