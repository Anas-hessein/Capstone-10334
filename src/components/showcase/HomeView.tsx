import React from 'react';
import {
  Activity,
  Box,
  Cpu,
  FileText,
  Radio,
  Users,
  Wrench,
} from 'lucide-react';
import finalYellowBlackImg from '../../assets/images/final_yellow_black_real_1797022736448.jpg';
import { ShowcaseTabId } from '../../data/mpdsShowcaseData';

interface HomeViewProps {
  onNavigate: (tab: ShowcaseTabId) => void;
  onOpenBrochure: () => void;
  onOpenBusinessModel: () => void;
}

const HOME_PIPELINE = [
  { label: 'SCT-013', sub: 'motor current' },
  { label: 'ADXL345', sub: 'vibration x/y/z' },
  { label: 'Pico W', sub: '3 s capture @ 3200 Hz' },
  { label: 'CSV', sub: '9,600 samples' },
  { label: '3 Models', sub: 'original / fine-tuned / features' },
  { label: 'Dashboard', sub: 'this web app' },
];

const HOME_METRICS = [
  { value: '3', label: 'FAULT CLASSES' },
  { value: '3200 Hz', label: 'CAPTURE RATE' },
  { value: '3 s', label: 'RECORDING WINDOW' },
  { value: '2', label: 'SENSOR CHANNELS' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onOpenBrochure,
  onOpenBusinessModel,
}) => {
  return (
    <div className="mx-auto max-w-[1120px] px-5 md:px-9 py-8 md:py-10 space-y-8">
      {/* setup_page() Hero Banner — left amber border matching Home.py */}
      <header className="ind-hero space-y-2">
        <p className="ind-kicker">CAPSTONE PROJECT / CONDITION MONITORING SYSTEM</p>
        <h1 className="text-3xl md:text-[34px] font-bold tracking-tight text-white leading-tight">
          Motor Fault Diagnosis
        </h1>
        <p className="text-sm text-[#8b949e] max-w-3xl leading-relaxed">
          Prototype → capture → three connected models → dashboard. Bearing faults,
          rotor unbalance and shaft misalignment.
        </p>
      </header>

      {/* .ind-card SYSTEM OVERVIEW matching Home.py */}
      <section className="ind-card p-0 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 p-6 space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <span className="ind-tag-solid">SYSTEM OVERVIEW</span>
            <h2 className="text-xl font-semibold text-white tracking-tight">
              From vibration + current signals to an early fault decision
            </h2>
            <p className="text-[13.5px] text-[#c9d1d9] leading-relaxed">
              This prototype instruments a small industrial motor with a current sensor
              and a vibration sensor. It records a precise 3-second window, and a
              machine-learning model classifies the machine condition:{' '}
              <strong className="text-white font-semibold">healthy</strong>,{' '}
              <strong className="text-white font-semibold">bearing fault</strong>,{' '}
              <strong className="text-white font-semibold">rotor unbalance</strong> or{' '}
              <strong className="text-white font-semibold">shaft misalignment</strong>.
              This dashboard combines hardware overview, live Pico W control, CSV
              signal analysis, 3D enclosure CAD, and project documents.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('models')}
              className="inline-flex items-center gap-2 rounded-[4px] bg-[#f5a623] px-4 py-2 text-xs font-semibold text-[#0e1117] hover:bg-[#fbbf4c] transition-colors whitespace-nowrap"
            >
              <Cpu className="h-3.5 w-3.5" />
              Open Model &amp; Testing
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pico')}
              className="inline-flex items-center gap-2 rounded-[4px] border border-[#344052] bg-[#0e1117] px-4 py-2 text-xs font-medium text-[#e6edf3] hover:border-[#4cc38a] transition-colors whitespace-nowrap"
            >
              <Radio className="h-3.5 w-3.5 text-[#4cc38a]" />
              Pico W Control
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 relative min-h-[210px] border-t lg:border-t-0 lg:border-l border-[#262e3a] bg-[#0e1117]">
          <img
            src={finalYellowBlackImg}
            alt="M.P.D.S yellow and black industrial enclosure prototype"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover block"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0e1117]/95 via-[#0e1117]/60 to-transparent pt-10 px-3.5 pb-3">
            <p className="font-mono-tabular text-[10px] tracking-[0.1em] text-[#f5a623]">
              92.63% SYSTEM · 1,979 EGP BOM
            </p>
          </div>
        </div>
      </section>

      {/* metrics() 4-column readout strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {HOME_METRICS.map((m) => (
          <div key={m.label} className="ind-metric space-y-1">
            <div className="text-2xl md:text-[28px] font-bold text-white font-mono-tabular leading-tight">
              {m.value}
            </div>
            <div className="text-[10px] font-mono-tabular font-semibold tracking-[0.14em] text-[#8b949e]">
              {m.label}
            </div>
          </div>
        ))}
      </section>

      {/* pipeline() horizontal flow */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">Signal path</h2>
        <div className="flex flex-col md:flex-row md:items-stretch gap-2">
          {HOME_PIPELINE.map((step, idx) => (
            <React.Fragment key={step.label}>
              <div className="ind-pipeline-node flex-1 min-w-0 flex flex-col justify-center">
                <span className="text-[13px] font-semibold text-white font-mono-tabular truncate">
                  {step.label}
                </span>
                <span className="text-[11px] text-[#8b949e] leading-snug mt-0.5">
                  {step.sub}
                </span>
              </div>
              {idx < HOME_PIPELINE.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden md:flex items-center justify-center text-[#f5a623] font-mono-tabular text-sm font-bold px-0.5 shrink-0"
                >
                  →
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* What is inside this dashboard — 3-col matching Home.py + Page 04 */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">What is inside this dashboard</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              tab: 'prototype' as ShowcaseTabId,
              tag: 'PAGE 01',
              title: '1 · The Prototype',
              accent: '#f5a623',
              body: 'Explains the hardware, why bearing damage, unbalance and misalignment matter, and how the 3-second capture turns a mechanical problem into data.',
            },
            {
              tab: 'models' as ShowcaseTabId,
              tag: 'PAGE 02',
              title: '2 · Model & Testing',
              accent: '#5ea8ff',
              body: 'Three controls: open live readings, upload a CSV for windowing and 62-feature FFT extraction, and review every comparison graph with explanation.',
            },
            {
              tab: 'team' as ShowcaseTabId,
              tag: 'PAGE 03',
              title: '3 · The Team',
              accent: '#4cc38a',
              body: 'The engineers behind the embedded sensing, the model, and the mechanical enclosure, linked directly to all three Weeks 1–14 logbooks.',
            },
            {
              tab: 'pico' as ShowcaseTabId,
              tag: 'PAGE 04',
              title: '4 · Pico W Control',
              accent: '#f05a5a',
              body: 'Direct Wi-Fi HTTP control for the Raspberry Pi Pico W: connect, check RAM/RSSI, start/stop 1 Hz live charts, and trigger 3 s or 5 s captures.',
            },
          ].map((c) => (
            <button
              key={c.tab}
              type="button"
              onClick={() => onNavigate(c.tab)}
              className="ind-card text-left hover:bg-[#1c222b] transition-colors flex flex-col gap-2"
              style={{ borderTopColor: c.accent }}
            >
              <span className="ind-tag" style={{ color: c.accent }}>
                {c.tag}
              </span>
              <h3 className="text-[15px] font-semibold text-white">{c.title}</h3>
              <p className="text-xs text-[#8b949e] leading-relaxed">{c.body}</p>
            </button>
          ))}
        </div>
      </section>

      {/* st.page_link Navigate row */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">Navigate</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            { tab: 'prototype' as ShowcaseTabId, label: 'Open the prototype page', icon: Wrench },
            { tab: 'models' as ShowcaseTabId, label: 'Open the model page', icon: Activity },
            { tab: 'team' as ShowcaseTabId, label: 'Open the team page', icon: Users },
            { tab: 'pico' as ShowcaseTabId, label: 'Open Pico W control', icon: Radio },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onNavigate(item.tab)}
                className="ind-page-link flex items-center gap-2.5 text-left text-xs font-medium text-[#e6edf3]"
              >
                <Icon className="h-3.5 w-3.5 text-[#f5a623] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Enclosure CAD & Project Deliverables */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">3D Enclosure &amp; Project Documents</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('cad')}
            className="ind-page-link flex items-center gap-2.5 text-left text-xs font-medium text-[#e6edf3]"
          >
            <Box className="h-3.5 w-3.5 text-[#5ea8ff] shrink-0" />
            <span className="truncate">IoT Junction Box 3D CAD</span>
          </button>
          <button
            type="button"
            onClick={onOpenBrochure}
            className="ind-page-link flex items-center gap-2.5 text-left text-xs font-medium text-[#e6edf3]"
          >
            <FileText className="h-3.5 w-3.5 text-[#f5a623] shrink-0" />
            <span className="truncate">Capstone Brochure</span>
          </button>
          <button
            type="button"
            onClick={onOpenBusinessModel}
            className="ind-page-link flex items-center gap-2.5 text-left text-xs font-medium text-[#e6edf3]"
          >
            <FileText className="h-3.5 w-3.5 text-[#4cc38a] shrink-0" />
            <span className="truncate">Business Model Canvas</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('documents')}
            className="ind-page-link flex items-center gap-2.5 text-left text-xs font-medium text-[#e6edf3]"
          >
            <FileText className="h-3.5 w-3.5 text-[#f5a623] shrink-0" />
            <span className="truncate">Portfolio, Poster, Handout &amp; Logs</span>
          </button>
        </div>
      </section>

      {/* note(..., kind="ok") matching Home.py */}
      <div className="ind-note-ok text-[13px] leading-relaxed">
        <strong className="text-[#4cc38a]">Current status:</strong> the prototype and
        3-second capture work on the Pico W. All three trained models are evaluated on
        unseen files. The best one (62 features) reaches{' '}
        <strong className="text-white font-mono-tabular">86.67%</strong> on completely
        unseen recordings (<strong className="text-white font-mono-tabular">92.63%</strong>{' '}
        overall system accuracy).
      </div>

      <p className="font-mono-tabular text-[11px] text-[#6e7681]">
        Use the left sidebar to switch pages at any time.
      </p>
    </div>
  );
};
