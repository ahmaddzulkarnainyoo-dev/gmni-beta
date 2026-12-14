"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const STEPS = [
  { number: "01", label: "Isu", title: "Mulai dari pertanyaan", copy: "Masukkan isu yang sedang ingin kamu pahami—bukan kesimpulan yang sudah jadi." },
  { number: "02", label: "Sumber", title: "Baca lintas pemberitaan", copy: "Radar mengumpulkan dan merapikan artikel agar pola tidak ditentukan oleh satu suara." },
  { number: "03", label: "Cluster", title: "Temukan keluarga narasi", copy: "Artikel dikelompokkan berdasarkan topik, aktor, bahasa, dan arah pembingkaiannya." },
  { number: "04", label: "Dalami", title: "Kembali ke buktinya", copy: "Buka kutipan, timeline, dan jaringan narasi untuk menguji pembacaanmu sendiri." },
] as const;

const DEMO_STATES = [
  { label: "ISU", caption: "satu pertanyaan", nodes: ["isu publik"], progress: 0 },
  { label: "SUMBER", caption: "10 pemberitaan", nodes: ["media A", "media B", "media C", "media D"], progress: 33 },
  { label: "CLUSTER", caption: "3 keluarga narasi", nodes: ["bingkai kebijakan", "aktor", "dampak"], progress: 66 },
  { label: "BUKTI", caption: "kutipan & konteks", nodes: ["kutipan", "timeline", "rujukan"], progress: 100 },
] as const;

export function RadarIntro({ onStart }: { onStart: () => void }) {
  const [activeStep, setActiveStep] = useState(0);
  const [demoIndex, setDemoIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const hasEntered = true;
  const demoRef = useRef<HTMLDivElement>(null);
  const demo = DEMO_STATES[demoIndex];
  const step = STEPS[activeStep];

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => setDemoIndex((current) => (current + 1) % DEMO_STATES.length), 5000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  useEffect(() => {
    const element = demoRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setIsPaused(true);
    }, { threshold: 0.15 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <main className={`radar-intro min-h-[calc(100vh-5rem)] overflow-hidden bg-[#11100f] text-[#f2ebdd] ${hasEntered ? "is-entered" : ""}`}>
      <div className="radar-intro-noise" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <header className="radar-reveal radar-reveal-1 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3"><span className="radar-mark" aria-hidden="true">✦</span><div><p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#c49a55]">Info Marhaen</p><p className="mt-1 font-serif text-sm text-[#c6bba8]">Ruang kajian media</p></div></div>
          <span className="rounded-full border border-[#f2ebdd]/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#c6bba8]">Radar / 01</span>
        </header>

        <section className="grid items-center gap-10 pb-12 pt-16 lg:grid-cols-[minmax(0,0.9fr)_minmax(28rem,1.1fr)] lg:pb-20 lg:pt-24">
          <div className="relative z-10">
            <p className="radar-reveal radar-reveal-2 mb-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.24em] text-[#c49a55]"><span className="h-px w-10 bg-[#c49a55]" />Radar Narasi</p>
            <h1 className="radar-reveal radar-reveal-3 max-w-2xl font-serif text-5xl font-semibold leading-[0.98] tracking-[-0.04em] text-[#f2ebdd] sm:text-7xl">Lihat bagaimana sebuah isu <em className="text-[#c49a55]">dibentuk.</em></h1>
            <p className="radar-reveal radar-reveal-4 mt-7 max-w-xl text-base leading-8 text-[#c6bba8] sm:text-lg">Sebuah ruang untuk membaca pola pemberitaan dengan lebih tenang: dari satu pertanyaan, menuju banyak sumber, lalu kembali pada bukti.</p>
            <div className="radar-reveal radar-reveal-5 mt-9 flex flex-wrap items-center gap-4"><button type="button" onClick={onStart} className="radar-primary-button min-h-12 rounded-full bg-[#f2ebdd] px-6 font-semibold text-[#11100f] transition hover:bg-[#c49a55] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2ebdd]">Mulai analisis <span aria-hidden="true" className="ml-2">↗</span></button><a href="/dasbor/radar/metode" className="min-h-12 rounded-full border border-[#f2ebdd]/25 px-5 py-3 text-sm text-[#c6bba8] transition hover:border-[#c49a55] hover:text-[#f2ebdd]">Lihat cara kerja</a></div>
            <div className="radar-reveal radar-reveal-6 mt-9 grid max-w-xl grid-cols-3 border-y border-[#f2ebdd]/15 py-4">
              <div><strong className="block font-serif text-xl text-[#f2ebdd]">10</strong><span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#8b8174]">sumber awal</span></div>
              <div className="border-l border-[#f2ebdd]/15 pl-4"><strong className="block font-serif text-xl text-[#f2ebdd]">3-5</strong><span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#8b8174]">keluarga narasi</span></div>
              <div className="border-l border-[#f2ebdd]/15 pl-4"><strong className="block font-serif text-xl text-[#f2ebdd]">1</strong><span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#8b8174]">jejak bukti</span></div>
            </div>
            <p className="radar-reveal radar-reveal-6 mt-6 max-w-md font-mono text-[10px] leading-5 tracking-wide text-[#8b8174]">Bukan alat untuk memvonis media. Alat untuk membaca lebih kritis.</p>
          </div>

          <div ref={demoRef} className="radar-funnel radar-reveal radar-reveal-4 relative mx-auto aspect-square w-full max-w-[38rem]" aria-label={`Demo alur Radar Narasi: ${demo.label}, ${demo.caption}`} role="img">
            <div className="radar-funnel-grid" aria-hidden="true" />
            <div className="radar-funnel-kicker"><span className="radar-live-dot" /> Metode visual / live demo</div>
            <div className="radar-funnel-corner radar-funnel-corner-tl" aria-hidden="true" /><div className="radar-funnel-corner radar-funnel-corner-br" aria-hidden="true" />
            <div className="radar-orbit radar-orbit-one" /><div className="radar-orbit radar-orbit-two" /><div className="radar-signal" aria-hidden="true" />
            <div className="radar-funnel-core"><span>{demo.label}</span><strong aria-hidden="true">→</strong><span>BUKTI</span></div>
            {demo.nodes.map((node, index) => <span key={`${demo.label}-${node}`} className={`radar-node radar-node-${index + 1}`} style={{ "--node-delay": `${index * 90}ms` } as CSSProperties}>{node}</span>)}
            <div className="radar-funnel-line radar-line-a" /><div className="radar-funnel-line radar-line-b" /><div className="radar-funnel-line radar-line-c" />
            <div className="radar-demo-caption"><span>{demo.caption}</span><button type="button" onClick={() => setIsPaused((paused) => !paused)} aria-label={isPaused ? "Putar demo" : "Jeda demo"}>{isPaused ? "Putar" : "Jeda"}</button></div>
            <div className="radar-demo-progress" aria-hidden="true"><span style={{ width: `${demo.progress}%` }} /></div>
          </div>
        </section>

        <section id="cara-kerja" className="border-t border-[#f2ebdd]/15 py-12 lg:py-16"><div className="grid gap-10 lg:grid-cols-[0.72fr_1.28fr]"><div><p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#c49a55]">Cara kerja</p><h2 className="mt-4 max-w-sm font-serif text-3xl leading-tight sm:text-4xl">Dari kecil ke lebar, lalu kembali ke detail.</h2></div><div><div className="grid grid-cols-2 border-l border-t border-[#f2ebdd]/15 sm:grid-cols-4">{STEPS.map((item, index) => <button key={item.number} type="button" onClick={() => setActiveStep(index)} className={`min-h-32 border-b border-r border-[#f2ebdd]/15 p-4 text-left transition sm:min-h-36 ${activeStep === index ? "bg-[#c49a55] text-[#11100f]" : "text-[#c6bba8] hover:bg-[#f2ebdd]/5"}`}><span className="font-mono text-[10px] opacity-70">{item.number}</span><span className="mt-5 block font-serif text-lg">{item.label}</span></button>)}</div><div className="mt-6 border-l-2 border-[#c49a55] pl-5" aria-live="polite"><p className="font-serif text-2xl text-[#f2ebdd]">{step.title}</p><p className="mt-2 max-w-xl text-sm leading-7 text-[#c6bba8]">{step.copy}</p></div></div></div></section>
        <footer className="flex flex-col gap-3 border-t border-[#f2ebdd]/15 pt-5 text-[10px] text-[#8b8174] sm:flex-row sm:items-center sm:justify-between"><span className="font-mono uppercase tracking-[0.18em]">Metode transparan · keputusan tetap di tanganmu</span><span>Radar Narasi / Info Marhaen</span></footer>
      </div>
    </main>
  );
}
