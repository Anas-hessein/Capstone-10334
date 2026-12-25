import React from 'react';
import { ArrowRight, Box, FileText } from 'lucide-react';
import finalYellowBlackImg from '../../assets/images/final_yellow_black_real_1797022736448.jpg';
import {
  KEY_METRICS,
  ShowcaseTabId,
  SIGNAL_PIPELINE_STEPS,
} from '../../data/mpdsShowcaseData';

interface OverviewViewProps {
  onNavigate: (tab: ShowcaseTabId) => void;
  onOpenBrochure: () => void;
  onOpenBusinessModel: () => void;
  onOpenCircuit: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  onNavigate,
  onOpenBrochure,
  onOpenBusinessModel,
  onOpenCircuit,
}) => {
  return (
    <div className="mx-auto max-w-[1200px] px-5 md:px-8 py-10 md:py-14 space-y-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-2">
          <div className="space-y-5">
            <p className="text-xs font-medium tracking-wider text-amber-400">
              Team 10334 · STEM Egypt · Industrial IoT Capstone
            </p>
            <h1
              className="text-4xl md:text-5xl font-bold tracking-tight text-white leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              Motor Predictive Diagnosis System
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-xl">
              A compact clip-on diagnostic unit combining SCT-013 current sensing
              and ADXL345 triaxial vibration at 3,200 Hz. It detects bearing
              faults, rotor unbalance, and shaft misalignment before unplanned
              motor downtime occurs.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('cad')}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Box className="h-4 w-4" />
                Explore 3D CAD
              </button>
              <button
                type="button"
                onClick={() => onNavigate('documents')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#151922] px-5 py-2.5 text-sm font-medium text-slate-100 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="h-4 w-4" />
                Browse Documents
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-400 font-mono-tabular">
              <span className="whitespace-nowrap">104 × 92 × 30.0 mm enclosure</span>
              <span className="whitespace-nowrap">Hawamdiya Sugar Refining Plant pilot</span>
              <span className="whitespace-nowrap">1/3 HP validation bench</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-white/10 bg-[#151922]">
            <img
              src={finalYellowBlackImg}
              alt="M.P.D.S yellow and black industrial enclosure prototype"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover block"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0a0c10]/95 via-[#0a0c10]/60 to-transparent pt-14 p-5">
              <p className="text-xs font-medium text-amber-300">
                Industrial Finish · Yellow &amp; Black
              </p>
              <p className="text-sm text-white font-medium mt-0.5">
                Fully assembled 3D-printed enclosure with 1.3&quot; OLED and lateral M12 probe ports
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section aria-label="Verified system specifications">
        <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/10 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          {KEY_METRICS.map((metric) => (
            <div key={metric.label} className="px-4 py-6 first:lg:pl-0 last:lg:pr-0">
              <div className="text-xs text-slate-400">{metric.label}</div>
              <div className="mt-1.5 flex items-baseline gap-1 font-mono-tabular">
                <span className="text-3xl font-semibold text-white tracking-tight">
                  {metric.value}
                </span>
                {metric.unit && (
                  <span className="text-sm font-medium text-amber-400">
                    {metric.unit}
                  </span>
                )}
              </div>
              <div className="mt-1.5 text-xs text-slate-400 leading-snug">
                {metric.detail}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Signal Path */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Signal Path
            </h2>
            <p className="text-sm text-slate-400 max-w-2xl">
              Every diagnostic run captures synchronized motor current and triaxial
              vibration, windows the signal, and evaluates 62 physical features.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('prototype')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              View Prototype &amp; Calibration
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenCircuit}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Circuit Diagram
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {SIGNAL_PIPELINE_STEPS.map((step) => (
            <div
              key={step.index}
              className="rounded-xl border border-white/10 bg-[#151922] p-5 flex flex-col gap-2"
            >
              <span className="text-xs font-mono-tabular text-amber-400">
                {step.index}
              </span>
              <h3 className="text-sm font-semibold text-white">{step.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {step.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* One-Tap Showcase Links */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold tracking-tight text-white">
          Explore the Project
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <button
            type="button"
            onClick={() => onNavigate('cad')}
            className="text-left rounded-xl border border-white/10 bg-[#151922] p-6 hover:border-amber-500/50 transition-colors flex flex-col justify-between gap-5"
          >
            <div className="space-y-2">
              <p className="text-xs text-slate-400">Interactive Hardware</p>
              <h3 className="text-lg font-semibold text-white">
                IoT Junction Box 3D CAD
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Orbit the 104 × 92 × 30 mm enclosure, inspect internal electronics,
                and switch material finishes in read-only view.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
              Open 3D Viewer
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenBrochure}
            className="text-left rounded-xl border border-white/10 bg-[#151922] p-6 hover:border-amber-500/50 transition-colors flex flex-col justify-between gap-5"
          >
            <div className="space-y-2">
              <p className="text-xs text-slate-400">Project Summary</p>
              <h3 className="text-lg font-semibold text-white">
                Capstone Brochure
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                View the tri-fold Team 10334 brochure with hardware specs,
                validation timeline, and contact details.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
              Open Brochure
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenBusinessModel}
            className="text-left rounded-xl border border-white/10 bg-[#151922] p-6 hover:border-amber-500/50 transition-colors flex flex-col justify-between gap-5"
          >
            <div className="space-y-2">
              <p className="text-xs text-slate-400">Commercial Strategy</p>
              <h3 className="text-lg font-semibold text-white">
                Business Model Canvas
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Inspect all nine canvas blocks covering partners, Hawamdiya Sugar
                pilot deployment, 1,979 EGP BOM cost, and revenue streams.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
              Open Canvas
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      </section>

    </div>
  );
};
