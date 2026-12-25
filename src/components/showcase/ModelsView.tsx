import React, { useState } from 'react';
import {
  BOM_ITEMS,
  computeTotalBomEgp,
  computeTotalFeatureCount,
  computeTotalTrainingWindows,
  CONFUSION_CLASS_FULL,
  CONFUSION_CLASS_LABELS,
  CONFUSION_MATRICES,
  FAULT_CLASSES,
  FFT_BANDS,
  MODEL_BENCHMARKS,
  PER_CLASS_METRICS,
  TRAINING_DISTRIBUTION,
} from '../../data/mpdsShowcaseData';

export const ModelsView: React.FC = () => {
  const totalBom = computeTotalBomEgp(BOM_ITEMS);
  const totalWindows = computeTotalTrainingWindows(TRAINING_DISTRIBUTION);
  const totalFeatures = computeTotalFeatureCount();
  const [activeMatrixId, setActiveMatrixId] = useState(CONFUSION_MATRICES[0].id);
  const activeMatrix =
    CONFUSION_MATRICES.find((m) => m.id === activeMatrixId) ?? CONFUSION_MATRICES[0];

  const getCellBg = (val: number, isDiag: boolean) => {
    if (val === 0) return 'rgba(255,255,255,0.03)';
    const intensity = Math.min(1, val / 30);
    if (isDiag) {
      return `rgba(76, 195, 138, ${(0.18 + intensity * 0.62).toFixed(2)})`;
    }
    return `rgba(240, 90, 90, ${(0.16 + intensity * 0.56).toFixed(2)})`;
  };

  return (
    <div className="mx-auto max-w-[1120px] px-5 md:px-9 py-6 md:py-8 space-y-10">
      <header className="space-y-2 border-b border-[#262e3a] pb-5">
        <p className="ind-kicker">
          8-Fold Leave-One-File-Out Validation · 120 Unseen Windows
        </p>
        <h2 className="text-2xl md:text-[26px] font-bold tracking-tight text-white">
          Model Benchmarks, Matrices &amp; Cost
        </h2>
        <p className="text-xs md:text-sm text-[#8b949e] leading-relaxed max-w-3xl">
          All scores are evaluated on unseen real-motor capture files (no random
          overlapping-window splits). The 62-feature Extra Trees ensemble achieves
          the strongest generalization across bearing, unbalance, and misalignment faults.
        </p>
      </header>

      {/* Accuracy Comparison + Honest Explanation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 ind-card p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-white">
              Accuracy Comparison (LOFO CV)
            </h3>
            <span className="text-[11px] font-mono-tabular text-[#f5a623]">
              80% target line
            </span>
          </div>

          <div className="space-y-5">
            {MODEL_BENCHMARKS.map((model) => {
              const cm = CONFUSION_MATRICES.find((m) => m.id === model.id);
              return (
                <div key={model.id} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-white">
                        {model.name}
                      </span>
                      <span className="ml-2 text-xs text-slate-400">
                        · {model.statusLabel}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3 font-mono-tabular shrink-0">
                      {cm && (
                        <span className="text-[11px] text-slate-400">
                          F1 {cm.macroF1Percent.toFixed(1)}%
                        </span>
                      )}
                      <span
                        className={`text-sm font-semibold ${
                          model.isBest ? 'text-amber-400' : 'text-slate-200'
                        }`}
                      >
                        {model.accuracyPercent.toFixed(2)}%
                      </span>
                    </div>
                  </div>

                  <div className="relative h-3 w-full rounded-[2px] bg-[#0e1117] border border-[#262e3a] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        model.isBest ? 'bg-[#f5a623]' : 'bg-[#5ea8ff]/65'
                      }`}
                      style={{ width: `${model.accuracyPercent}%` }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 w-px bg-[#4cc38a]/80"
                      style={{ left: '80%' }}
                    />
                  </div>

                  <p className="text-xs text-slate-400 leading-snug">
                    {model.notes}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 ind-card p-6 space-y-4" style={{ borderTopColor: '#5ea8ff' }}>
          <h3 className="text-base font-semibold text-white">
            Monitored Motor Conditions
          </h3>
          <p className="text-xs text-[#8b949e] leading-relaxed">
            Each 3-second recording (9,600 samples at 3,200 Hz) is segmented into
            2,048-sample windows with a 512-sample step (75% overlap, 15 windows per file).
          </p>
          <div className="divide-y divide-[#262e3a]">
            {FAULT_CLASSES.map((fc) => (
              <div key={fc.name} className="py-3.5 first:pt-1 last:pb-0 space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-white">
                    {fc.name}
                  </span>
                  <span className="text-xs font-mono-tabular text-amber-400/90 shrink-0">
                    {fc.highlight}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {fc.signature}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Confusion Matrix Switcher + Per-Class Metrics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-white">
                Confusion Matrix (120 Unseen Windows)
              </h3>
              <p className="text-xs text-[#8b949e] mt-0.5">
                Rows = true class · Columns = predicted class (30 windows per class)
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-[#f5a623] font-semibold">
              {activeMatrix.accuracyPercent.toFixed(2)}% acc · {activeMatrix.macroF1Percent.toFixed(2)}% F1
            </span>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Select model confusion matrix">
            {CONFUSION_MATRICES.map((m) => {
              const selected = m.id === activeMatrix.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveMatrixId(m.id)}
                  className={`rounded-[4px] border px-3 py-1.5 text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'border-[#f5a623] bg-[#f5a623]/15 text-[#f5a623]'
                      : 'border-[#262e3a] bg-[#0e1117] text-[#c9d1d9] hover:text-white hover:border-[#344052]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full max-w-[460px] border-separate border-spacing-1.5 text-center mx-auto">
              <thead>
                <tr>
                  <th className="w-28 text-[11px] font-normal text-[#8b949e] text-right pr-2">
                    True ↓ / Pred →
                  </th>
                  {CONFUSION_CLASS_LABELS.map((col, ci) => (
                    <th
                      key={col}
                      className="py-1 text-xs font-mono-tabular font-semibold text-[#c9d1d9]"
                      title={CONFUSION_CLASS_FULL[ci]}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activeMatrix.matrix.map((row, ri) => (
                  <tr key={CONFUSION_CLASS_LABELS[ri]}>
                    <th className="text-right pr-2 text-xs font-medium text-[#c9d1d9] whitespace-nowrap">
                      {CONFUSION_CLASS_FULL[ri]}
                    </th>
                    {row.map((val, ci) => {
                      const isDiag = ri === ci;
                      return (
                        <td
                          key={ci}
                          className="h-14 w-16 rounded-[3px] font-mono-tabular text-sm font-semibold border border-[#262e3a] transition-colors"
                          style={{
                            backgroundColor: getCellBg(val, isDiag),
                            color: val > 0 ? '#ffffff' : '#6e7681',
                          }}
                          title={`True: ${CONFUSION_CLASS_FULL[ri]} · Predicted: ${CONFUSION_CLASS_FULL[ci]} (${val} windows)`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-[#8b949e] leading-relaxed border-t border-[#262e3a] pt-3">
            {activeMatrix.note}
          </p>
        </div>

        {/* Per-Class Validation Table + Training Distribution */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white">
                Extra Trees Per-Class Scores
              </h3>
              <p className="text-xs text-[#8b949e] mt-0.5">
                8-fold LOFO validation across all 4 fault categories
              </p>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#262e3a] text-[#8b949e]">
                  <th className="py-2 pr-2 font-medium">Class</th>
                  <th className="py-2 px-2 font-medium text-right">Prec.</th>
                  <th className="py-2 px-2 font-medium text-right">Recall</th>
                  <th className="py-2 pl-2 font-medium text-right">F1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262e3a]/70">
                {PER_CLASS_METRICS.map((row) => (
                  <tr
                    key={row.className}
                    className={row.highlight ? 'bg-[#4cc38a]/[0.07]' : undefined}
                  >
                    <td className="py-2.5 pr-2 font-medium text-white">{row.className}</td>
                    <td className="py-2.5 px-2 text-right font-mono-tabular text-[#c9d1d9]">
                      {row.precisionPct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-tabular text-[#c9d1d9]">
                      {row.recallPct.toFixed(1)}%
                    </td>
                    <td
                      className={`py-2.5 pl-2 text-right font-mono-tabular font-semibold ${
                        row.highlight ? 'text-[#4cc38a]' : 'text-[#f5a623]'
                      }`}
                    >
                      {row.f1Pct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-white">
                Training Set Distribution
              </h3>
              <span className="text-xs font-mono-tabular text-[#8b949e]">
                {totalWindows.toLocaleString()} windows
              </span>
            </div>
            <div className="space-y-3">
              {TRAINING_DISTRIBUTION.map((item) => (
                <div key={item.className} className="space-y-1">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-[#c9d1d9]">{item.className}</span>
                    <span className="font-mono-tabular text-white font-medium">
                      {item.windows.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-[2px] bg-[#0e1117] border border-[#262e3a] overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${(item.windows / 5000) * 100}%`,
                        backgroundColor: item.accentHex,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 62 Physical Features & 5 FFT Frequency Bands */}
      <section className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h3 className="text-lg font-semibold text-white">
              {totalFeatures}-Feature Signal Extraction Pipeline
            </h3>
            <p className="text-xs text-[#8b949e] leading-relaxed">
              Instead of feeding raw unscaled waveforms into a deep network on a small
              dataset, each 2,048-sample window (Δf = 1.5625 Hz, Nyquist = 1,600 Hz) is
              summarized into 62 physical descriptors fed to a 400-tree Extra Trees ensemble.
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-[#f5a623] font-semibold">
            6 |a| + 4 × (9 + 5 FFT) = {totalFeatures}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-[#262e3a] pt-5">
          <div className="space-y-1.5">
            <p className="ind-kicker">06 FEATURES</p>
            <h4 className="text-sm font-semibold text-white">
              Vibration Magnitude |a|
            </h4>
            <p className="text-xs text-[#8b949e] leading-relaxed">
              Mean, standard deviation, RMS, absolute peak, kurtosis, and crest factor
              computed from √(ax² + ay² + az²).
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="ind-kicker">36 FEATURES</p>
            <h4 className="text-sm font-semibold text-white">
              Per-Channel Time &amp; Spectral (×4)
            </h4>
            <p className="text-xs text-[#8b949e] leading-relaxed">
              Across current, ax, ay, and az: mean, std, RMS, peak, kurtosis, skewness,
              crest factor, dominant FFT frequency, and spectral centroid.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="ind-kicker">20 FEATURES</p>
            <h4 className="text-sm font-semibold text-white">
              5 Relative FFT Energy Bands (×4)
            </h4>
            <p className="text-xs text-[#8b949e] leading-relaxed">
              Normalized FFT power ratio across five diagnostic frequency bands capturing
              unbalance, misalignment, looseness, and bearing impacts.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {FFT_BANDS.map((band) => (
            <div
              key={band.rangeHz}
              className="rounded-[4px] border border-[#262e3a] bg-[#0e1117] p-3.5 space-y-1"
            >
              <p className="text-xs font-mono-tabular font-semibold text-[#f5a623]">
                {band.rangeHz}
              </p>
              <p className="text-xs font-medium text-white">{band.label}</p>
              <p className="text-[11px] text-[#8b949e] leading-snug">{band.focus}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Feature Extraction Wins */}
      <section className="border-t border-[#262e3a] pt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="ind-card space-y-2" style={{ borderTopColor: '#f5a623' }}>
          <h3 className="text-sm font-semibold text-white">No Data Leakage</h3>
          <p className="text-xs text-[#8b949e] leading-relaxed">
            Models are scored with 8-fold leave-one-file-out cross-validation so
            windows from the same physical recording never appear in both train and test.
          </p>
        </div>
        <div className="ind-card space-y-2" style={{ borderTopColor: '#4cc38a' }}>
          <h3 className="text-sm font-semibold text-white">High Bearing Precision</h3>
          <p className="text-xs text-[#8b949e] leading-relaxed">
            Bearing fault recordings exhibit distinct low vibration RMS and clear
            impact frequencies, achieving 100% F1 with the feature-based model.
          </p>
        </div>
        <div className="ind-card space-y-2" style={{ borderTopColor: '#5ea8ff' }}>
          <h3 className="text-sm font-semibold text-white">Honest Failure Reporting</h3>
          <p className="text-xs text-[#8b949e] leading-relaxed">
            The two real unbalance files behave differently under load, and the hybrid
            CNN test (52.50%) is preserved transparently alongside the winning 86.67% model.
          </p>
        </div>
      </section>

      {/* Verified Prototype BOM Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h3 className="text-lg font-semibold tracking-tight text-white">
            Prototype Bill of Materials
          </h3>
          <span className="text-xs font-mono-tabular text-[#f5a623] font-semibold">
            Total: {totalBom.toLocaleString()} EGP
          </span>
        </div>

        <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-[#262e3a] text-xs text-[#8b949e]">
                <th className="py-3 px-5 font-medium">Component</th>
                <th className="py-3 px-5 font-medium">Specification</th>
                <th className="py-3 px-5 font-medium text-right">Unit Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262e3a]/70 text-sm">
              {BOM_ITEMS.map((item) => (
                <tr key={item.component}>
                  <td className="py-3.5 px-5 font-medium text-white">
                    {item.component}
                  </td>
                  <td className="py-3.5 px-5 text-[#8b949e] text-xs md:text-sm">
                    {item.specification}
                  </td>
                  <td className="py-3.5 px-5 font-mono-tabular text-[#e6edf3] text-right whitespace-nowrap">
                    {item.costEgp.toLocaleString()} EGP
                  </td>
                </tr>
              ))}
              <tr className="bg-[#0e1117]/60">
                <td className="py-3.5 px-5 font-semibold text-white" colSpan={2}>
                  Total Prototype Electronics BOM
                </td>
                <td className="py-3.5 px-5 font-mono-tabular font-semibold text-[#f5a623] text-right whitespace-nowrap">
                  {totalBom.toLocaleString()} EGP
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
