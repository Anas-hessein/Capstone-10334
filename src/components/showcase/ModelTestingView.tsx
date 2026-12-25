import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckSquare,
  FileSpreadsheet,
  Info,
  Play,
  Radio,
  UploadCloud,
} from 'lucide-react';
import { FFT_BANDS, ShowcaseTabId } from '../../data/mpdsShowcaseData';
import {
  BLOCK_STEP,
  computeChannelStats,
  DEFAULT_STEP,
  extract62Features,
  ParsedMotorCsv,
  parseMotorCsv,
  SAMPLE_RATE_HZ,
  SignalWindow,
  sliceWindows,
  WindowFeatures62,
} from '../../utils/motorSignal';
import { PicoCaptureResult } from '../../utils/picoClient';
import { ModelsView } from './ModelsView';

interface ModelTestingViewProps {
  lastCapture: PicoCaptureResult | null;
  picoIp: string;
  onNavigate: (tab: ShowcaseTabId) => void;
}

type ModelWorkspaceMode = 'live' | 'upload' | 'compare';

interface AnalysisResult {
  filename: string;
  totalRows: number;
  format: 'raw' | 'window-rows';
  stepUsed: number;
  maxPossible: number;
  windows: SignalWindow[];
  features: WindowFeatures62[];
  message: string | null;
  ignoredLabelColumn?: string;
}

const MODEL_CARDS = [
  {
    id: 'orig',
    label: '1 · Original CNN',
    score: '50.00%',
    file: 'best_motor_model.keras',
    accent: '#94a3b8',
    desc: 'Initial saved CNN tested as-is to quantify domain shift on real motor captures.',
  },
  {
    id: 'ft',
    label: '2 · Fine-tuned CNN',
    score: '71.67%',
    file: 'best_motor_model_finetuned.keras',
    accent: '#5EA8FF',
    desc: 'Same 1D-CNN fine-tuned across the 8 real motor capture files under LOFO CV.',
  },
  {
    id: 'et',
    label: '3 · Feature extraction (best)',
    score: '86.67%',
    file: 'real_motor_feature_model.pkl',
    accent: '#4CC38A',
    desc: 'Tuned Extra Trees (T = 400) on 62 physical time & FFT frequency descriptors.',
  },
];

function buildWaveformPoints(
  arr: Float64Array,
  width: number,
  height: number,
  padX: number,
  padY: number
): { pts: string; min: number; max: number } {
  const maxPts = 256;
  const stride = Math.max(1, Math.floor(arr.length / maxPts));
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < arr.length; i += stride) {
    const v = arr[i];
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1e-4;
  const coords: string[] = [];
  const count = Math.ceil(arr.length / stride);
  let k = 0;
  for (let i = 0; i < arr.length; i += stride) {
    const x = padX + (k / Math.max(1, count - 1)) * (width - padX * 2);
    const y = height - padY - ((arr[i] - min) / span) * (height - padY * 2);
    coords.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    k++;
  }
  return { pts: coords.join(' '), min, max };
}

export const ModelTestingView: React.FC<ModelTestingViewProps> = ({
  lastCapture,
  picoIp,
  onNavigate,
}) => {
  const [mode, setMode] = useState<ModelWorkspaceMode>('compare');
  const [selectedModels, setSelectedModels] = useState<Record<string, boolean>>({
    orig: true,
    ft: true,
    et: true,
  });
  const [windowMode, setWindowMode] = useState<'all' | 'custom'>('all');
  const [customWindowCount, setCustomWindowCount] = useState<number>(4);
  const [stepSize, setStepSize] = useState<number>(DEFAULT_STEP);
  const [parsedCsv, setParsedCsv] = useState<ParsedMotorCsv | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [activeWindowIdx, setActiveWindowIdx] = useState<number>(0);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleModel = (id: string) => {
    setSelectedModels((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const loadCsvText = (text: string, filename: string) => {
    setParseError(null);
    setAnalysis(null);
    setActiveWindowIdx(0);
    try {
      const parsed = parseMotorCsv(text, filename);
      setParsedCsv(parsed);
      setStepSize(parsed.defaultStep);
    } catch (err) {
      setParsedCsv(null);
      setParseError(
        err instanceof Error ? err.message : 'Unable to parse CSV file.'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadCsvText(reader.result, file.name);
      }
    };
    reader.onerror = () => setParseError('Could not read the selected file.');
    reader.readAsText(file);
  };

  const handleUseLastPicoCapture = () => {
    if (!lastCapture) return;
    loadCsvText(lastCapture.csvText, lastCapture.filename);
  };

  const handleRunAnalysis = () => {
    if (!parsedCsv) return;
    setIsAnalyzing(true);
    setParseError(null);
    // Defer briefly so button spinner state paints cleanly
    window.setTimeout(() => {
      try {
        const req = windowMode === 'all' ? 'all' : customWindowCount;
        const sliced = sliceWindows(parsedCsv, stepSize, req);
        if (sliced.isError) {
          setParseError(sliced.message);
          setAnalysis(null);
        } else {
          const features = sliced.windows.map((w) =>
            extract62Features(w, SAMPLE_RATE_HZ)
          );
          setAnalysis({
            filename: parsedCsv.filename,
            totalRows: parsedCsv.totalRows,
            format: parsedCsv.format,
            stepUsed: stepSize,
            maxPossible: sliced.maxPossible,
            windows: sliced.windows,
            features,
            message: sliced.message,
            ignoredLabelColumn: parsedCsv.ignoredLabelColumn,
          });
          setActiveWindowIdx(0);
        }
      } catch (err) {
        setParseError(
          err instanceof Error ? err.message : 'Window analysis failed.'
        );
      } finally {
        setIsAnalyzing(false);
      }
    }, 20);
  };

  const activeWindow = analysis?.windows[activeWindowIdx] ?? null;
  const activeFeatures = analysis?.features[activeWindowIdx] ?? null;
  const activeStats = useMemo(
    () => (activeWindow ? computeChannelStats(activeWindow) : []),
    [activeWindow]
  );

  const selectedModelCount = Object.values(selectedModels).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Page Header & 3-Mode Switcher matching 2_Model.py */}
      <div className="mx-auto max-w-[1120px] px-5 md:px-9 pt-8 md:pt-10 space-y-6">
        <header className="ind-hero space-y-2">
          <p className="ind-kicker">PAGE 02 / MODEL &amp; TESTING</p>
          <h1 className="text-3xl md:text-[34px] font-bold tracking-tight text-white leading-tight">
            Models, CSV Analyzer &amp; Benchmarks
          </h1>
          <p className="text-sm text-[#8b949e] max-w-3xl leading-relaxed">
            Switch between live Pico W reading, CSV upload with real 2,048-sample
            windowing and 62-feature FFT extraction, and honest 8-fold leave-one-file-out
            comparison graphs.
          </p>
        </header>

        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
          role="tablist"
          aria-label="Model and Testing modes"
        >
          {[
            {
              id: 'live' as ModelWorkspaceMode,
              label: 'LIVE READING',
              sub: 'Connect to Pico W 1 Hz stream',
              icon: Radio,
              accent: '#4cc38a',
            },
            {
              id: 'upload' as ModelWorkspaceMode,
              label: 'THREE MODELS + UPLOAD',
              sub: 'CSV windowing, waveforms & 62 FFT features',
              icon: UploadCloud,
              accent: '#5ea8ff',
            },
            {
              id: 'compare' as ModelWorkspaceMode,
              label: 'COMPARISON & GRAPHS',
              sub: 'LOFO CV accuracy, confusion matrices & BOM',
              icon: BarChart3,
              accent: '#f5a623',
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(item.id)}
                className={`text-left rounded-[4px] border p-4 transition-colors flex items-start gap-3 ${
                  active
                    ? 'bg-[#161b22] border-[#344052] border-t-[3px]'
                    : 'bg-[#11161d] border-[#262e3a] hover:border-[#344052]'
                }`}
                style={active ? { borderTopColor: item.accent } : undefined}
              >
                <div
                  className="h-8 w-8 rounded-[3px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: active ? `${item.accent}20` : 'rgba(255,255,255,0.04)',
                    color: active ? item.accent : '#8b949e',
                  }}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-[11px] font-mono-tabular font-semibold tracking-[0.1em] ${
                      active ? 'text-white' : 'text-[#c9d1d9]'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p className="text-[11px] text-[#8b949e] mt-0.5 leading-snug">
                    {item.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode 1: Live Reading */}
      {mode === 'live' && (
        <div className="mx-auto max-w-[1120px] px-5 md:px-9 pb-12 space-y-6">
          <div className="ind-card p-6 md:p-7 space-y-5" style={{ borderTopColor: '#4cc38a' }}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="ind-tag" style={{ color: '#4cc38a' }}>
                  LIVE HARDWARE FEED
                </p>
                <h2 className="text-xl font-semibold text-white">
                  Read directly from Pico W ({picoIp})
                </h2>
                <p className="text-[13.5px] text-[#8b949e] leading-relaxed">
                  Live 1 Hz telemetry and 3 s / 5 s synchronized CSV capture live in the{' '}
                  <strong className="text-[#e6edf3]">04 · Pico W Control</strong> page. Once
                  you record a capture there, come straight back to{' '}
                  <strong className="text-[#e6edf3]">Three Models + Upload</strong> to
                  inspect every 2,048-sample window and its 62 FFT features.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pico')}
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#4cc38a] px-4 py-2 text-xs font-semibold text-[#0e1117] hover:bg-[#62d19b] transition-colors whitespace-nowrap"
              >
                <Radio className="h-3.5 w-3.5" />
                Open Pico W Control
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {lastCapture && (
              <div className="ind-note-ok flex flex-wrap items-center justify-between gap-3 text-xs">
                <span>
                  Cached capture: <strong className="text-white">{lastCapture.filename}</strong> ({lastCapture.durationSec} s)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    handleUseLastPicoCapture();
                    setMode('upload');
                  }}
                  className="text-[#4cc38a] font-semibold hover:text-[#7ee2b2] underline underline-offset-2"
                >
                  Open in CSV Analyzer →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 2: Three Models + Upload (Real Browser CSV & FFT Analyzer) */}
      {mode === 'upload' && (
        <div className="mx-auto max-w-[1120px] px-5 md:px-9 pb-14 space-y-6">
          {/* Model selection cards */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-white">
              Select models ({selectedModelCount} selected)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {MODEL_CARDS.map((mc) => {
                const checked = selectedModels[mc.id];
                return (
                  <button
                    key={mc.id}
                    type="button"
                    onClick={() => toggleModel(mc.id)}
                    className={`text-left rounded-[4px] border p-4 transition-colors space-y-2 ${
                      checked
                        ? 'bg-[#161b22] border-[#344052] border-t-[3px]'
                        : 'bg-[#11161d] border-[#262e3a] opacity-70 hover:opacity-100'
                    }`}
                    style={checked ? { borderTopColor: mc.accent } : undefined}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
                        <CheckSquare
                          className="h-4 w-4 shrink-0"
                          style={{ color: checked ? mc.accent : '#64748b' }}
                        />
                        {mc.label}
                      </span>
                      <span
                        className="text-xs font-mono-tabular font-semibold"
                        style={{ color: mc.accent }}
                      >
                        {mc.score}
                      </span>
                    </div>
                    <p className="text-xs text-[#8b949e] leading-relaxed">{mc.desc}</p>
                    <p className="text-[10px] font-mono-tabular text-[#6e7681]">{mc.file}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Upload & Controls */}
          <section className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-[#f5a623]" />
                  Upload motor capture CSV
                </h2>
                <p className="text-xs text-[#8b949e]">
                  Accepts raw captures (<code className="font-mono-tabular text-[#c9d1d9]">t_s, current_a, ax_g, ay_g, az_g</code>) or exported window rows (<code className="font-mono-tabular text-[#c9d1d9]">s0000_current…s2047_az</code>). Label columns like <code className="font-mono-tabular text-[#c9d1d9]">Normal</code> are ignored automatically.
                </p>
              </div>
              {lastCapture && (
                <button
                  type="button"
                  onClick={handleUseLastPicoCapture}
                  className="rounded-[4px] border border-[#4cc38a]/40 bg-[#4cc38a]/15 px-3.5 py-2 text-xs font-semibold text-[#4cc38a] hover:bg-[#4cc38a]/25 transition-colors"
                >
                  Use the last Pico capture ({lastCapture.filename})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-[4px] border border-dashed border-[#f5a623]/55 bg-[#0e1117] px-5 py-3 text-xs font-medium text-[#f9e4bd] hover:bg-[#f5a623]/10 transition-colors"
              >
                <UploadCloud className="h-4 w-4 text-[#f5a623]" />
                {parsedCsv ? `Loaded: ${parsedCsv.filename} (change file)` : 'Choose CSV file'}
              </button>

              {parsedCsv && (
                <div className="text-xs font-mono-tabular text-[#c9d1d9] space-y-0.5">
                  <div>
                    Format: <strong className="text-white">{parsedCsv.format === 'raw' ? 'Raw samples' : 'Window rows'}</strong> · {parsedCsv.totalRows.toLocaleString()} rows
                  </div>
                  <div className="text-[#8b949e]">
                    Can make up to <strong className="text-[#f5a623]">{parsedCsv.maxPossibleWindows}</strong> windows
                    {parsedCsv.ignoredLabelColumn ? ` · Ignoring text column "${parsedCsv.ignoredLabelColumn}"` : ''}
                    {parsedCsv.isCombinedTestFile ? ' · Auto-detected combined_test_windows (step 2048)' : ''}
                  </div>
                </div>
              )}
            </div>

            {/* Adaptive Window Count & Step */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#262e3a] items-end">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#c9d1d9] block">
                  How many windows should I analyze?
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={windowMode}
                    onChange={(e) => setWindowMode(e.target.value as 'all' | 'custom')}
                    className="rounded-[4px] border border-[#344052] bg-[#0e1117] px-3 py-2 text-xs text-white focus:border-[#f5a623] focus:outline-none"
                  >
                    <option value="all">All possible windows</option>
                    <option value="custom">Exact number</option>
                  </select>
                  {windowMode === 'custom' && (
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={customWindowCount}
                      onChange={(e) =>
                        setCustomWindowCount(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-20 rounded-[4px] border border-[#344052] bg-[#0e1117] px-2.5 py-2 text-xs font-mono-tabular text-white focus:border-[#f5a623] focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#c9d1d9] block">
                  Window step
                </label>
                <select
                  value={stepSize}
                  onChange={(e) => setStepSize(Number(e.target.value))}
                  disabled={parsedCsv?.format === 'window-rows'}
                  className="w-full rounded-[4px] border border-[#344052] bg-[#0e1117] px-3 py-2 text-xs text-white focus:border-[#f5a623] focus:outline-none disabled:opacity-50"
                >
                  <option value={DEFAULT_STEP}>512 samples (75% training overlap)</option>
                  <option value={BLOCK_STEP}>2,048 samples (non-overlapping blocks)</option>
                </select>
              </div>

              <div className="flex justify-start sm:justify-end">
                <button
                  type="button"
                  onClick={handleRunAnalysis}
                  disabled={!parsedCsv || isAnalyzing}
                  className="inline-flex items-center gap-2 rounded-[4px] bg-[#f5a623] px-5 py-2 text-xs font-semibold text-[#0e1117] hover:bg-[#fbbf4c] disabled:opacity-50 transition-colors"
                >
                  <Play className="h-3.5 w-3.5" />
                  {isAnalyzing ? 'Extracting FFT features…' : 'Run analysis'}
                </button>
              </div>
            </div>

            {parseError && (
              <div className="rounded-[4px] border border-[#f05a5a]/40 border-l-4 border-l-[#f05a5a] bg-[#f05a5a]/10 px-4 py-3 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-[#f05a5a] shrink-0" />
                <span>{parseError}</span>
              </div>
            )}

            {/* Honest note about Python weights */}
            <div className="ind-note-info text-xs flex items-start gap-2.5 leading-relaxed">
              <Info className="h-4 w-4 text-[#5ea8ff] shrink-0 mt-0.5" />
              <span>
                This browser workspace runs the full real <strong className="text-white">CSV parser, 2,048-sample sliding windowing, 4-channel waveform graphs, and 62-feature 2,048-point FFT extraction</strong> directly on your file. The trained <code className="font-mono-tabular text-[11px]">.keras</code> / <code className="font-mono-tabular text-[11px]">.pkl</code> model weight files were not bundled in this web repository, so class-label inference is not fabricated here.
              </span>
            </div>
          </section>

          {/* Analysis Output */}
          {analysis && activeWindow && activeFeatures && (
            <section className="space-y-6">
              {analysis.message && (
                <div className="ind-note-warn text-xs">
                  {analysis.message}
                </div>
              )}

              {/* Summary Strip matching logbook p. 26 */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  { label: 'ROWS PARSED', value: analysis.totalRows.toLocaleString() },
                  { label: 'WINDOWS ANALYZED', value: `${analysis.windows.length} / ${analysis.maxPossible}` },
                  { label: 'STEP SIZE', value: `${analysis.stepUsed}` },
                  { label: 'FEATURES / WINDOW', value: `${activeFeatures.vector.length}` },
                ].map((m) => (
                  <div key={m.label} className="ind-metric space-y-1">
                    <p className="text-xl font-bold text-[#f5a623] font-mono-tabular">{m.value}</p>
                    <p className="text-[10px] font-mono-tabular font-semibold tracking-[0.12em] text-[#8b949e]">{m.label}</p>
                  </div>
                ))}
              </div>

              {/* Selectable Single Window 4-Channel Waveform Graph */}
              <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-white flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[#f5a623]" />
                      One window — the 4 sensor values
                    </h3>
                    <p className="text-xs font-mono-tabular text-[#8b949e] mt-0.5">
                      Window {activeWindowIdx + 1} · samples {activeWindow.startSample.toLocaleString()}–{activeWindow.endSample.toLocaleString()} (2,048 samples · 0.64 s)
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#c9d1d9]">
                    <span>Inspect window</span>
                    <select
                      value={activeWindowIdx}
                      onChange={(e) => setActiveWindowIdx(Number(e.target.value))}
                      className="rounded-[4px] border border-[#344052] bg-[#0e1117] px-3 py-1.5 text-xs font-mono-tabular text-white focus:border-[#f5a623] focus:outline-none"
                    >
                      {analysis.windows.map((_, i) => (
                        <option key={i} value={i}>
                          Window {i + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {[
                    { data: activeWindow.current, label: 'current_a (A)', color: '#f5a623' },
                    { data: activeWindow.ax, label: 'ax_g (g)', color: '#5ea8ff' },
                    { data: activeWindow.ay, label: 'ay_g (g)', color: '#4cc38a' },
                    { data: activeWindow.az, label: 'az_g (g)', color: '#f05a5a' },
                  ].map((ch) => {
                    const wf = buildWaveformPoints(ch.data, 440, 100, 10, 10);
                    return (
                      <div key={ch.label} className="rounded-[4px] border border-[#262e3a] bg-[#0e1117] p-3 space-y-1.5">
                        <div className="flex justify-between text-[11px] font-mono-tabular">
                          <span style={{ color: ch.color }} className="font-semibold">
                            {ch.label}
                          </span>
                          <span className="text-[#6e7681]">
                            {wf.min.toFixed(3)} to {wf.max.toFixed(3)}
                          </span>
                        </div>
                        <svg viewBox="0 0 440 100" className="w-full h-auto">
                          <line x1="0" y1="25" x2="440" y2="25" stroke="#1e2530" strokeWidth="1" />
                          <line x1="0" y1="50" x2="440" y2="50" stroke="#262e3a" strokeWidth="1" />
                          <line x1="0" y1="75" x2="440" y2="75" stroke="#1e2530" strokeWidth="1" />
                          <polyline
                            fill="none"
                            stroke={ch.color}
                            strokeWidth="1.5"
                            points={wf.pts}
                          />
                        </svg>
                      </div>
                    );
                  })}
                </div>

                {/* Per-channel Min / Mean / Max / RMS */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#262e3a] text-[#8b949e]">
                        <th className="py-2 pr-3 font-medium">Channel</th>
                        <th className="py-2 px-3 font-medium text-right">Min</th>
                        <th className="py-2 px-3 font-medium text-right">Mean</th>
                        <th className="py-2 px-3 font-medium text-right">Max</th>
                        <th className="py-2 pl-3 font-medium text-right">RMS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#262e3a]/70 font-mono-tabular">
                      {activeStats.map((st) => (
                        <tr key={st.channel}>
                          <td className="py-2.5 pr-3 font-sans text-white font-medium">
                            {st.label} ({st.unit})
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#c9d1d9]">{st.min.toFixed(4)}</td>
                          <td className="py-2.5 px-3 text-right text-[#c9d1d9]">{st.mean.toFixed(4)}</td>
                          <td className="py-2.5 px-3 text-right text-[#c9d1d9]">{st.max.toFixed(4)}</td>
                          <td className="py-2.5 pl-3 text-right text-[#f5a623] font-semibold">{st.rms.toFixed(4)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Extracted 62 Physical Features */}
              <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-white">
                    Extracted 62 Physical Features (Window {activeWindowIdx + 1})
                  </h3>
                  <span className="text-xs font-mono-tabular text-[#f5a623]">
                    Δf = 1.5625 Hz · Nyquist = 1,600 Hz
                  </span>
                </div>

                {/* 6 Magnitude features */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {[
                    ['|a| Mean', activeFeatures.magnitude.mean],
                    ['|a| Std', activeFeatures.magnitude.std],
                    ['|a| RMS', activeFeatures.magnitude.rms],
                    ['|a| Peak', activeFeatures.magnitude.peak],
                    ['|a| Kurtosis', activeFeatures.magnitude.kurtosis],
                    ['|a| Crest', activeFeatures.magnitude.crestFactor],
                  ].map(([lbl, val]) => (
                    <div key={String(lbl)} className="rounded-[4px] border border-[#262e3a] bg-[#0e1117] px-3 py-2.5">
                      <div className="text-[10px] font-mono-tabular text-[#8b949e]">{lbl}</div>
                      <div className="text-sm font-mono-tabular font-semibold text-white mt-0.5">
                        {Number(val).toFixed(4)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Per-channel FFT & Spectral Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs min-w-[700px]">
                    <thead>
                      <tr className="border-b border-[#262e3a] text-[#8b949e]">
                        <th className="py-2 pr-2 font-medium">Channel</th>
                        <th className="py-2 px-2 font-medium text-right">Dom. Freq</th>
                        <th className="py-2 px-2 font-medium text-right">Centroid</th>
                        <th className="py-2 px-2 font-medium text-right">Kurtosis</th>
                        <th className="py-2 px-2 font-medium text-right">Skew</th>
                        <th className="py-2 px-2 font-medium text-right">Crest</th>
                        {FFT_BANDS.map((b) => (
                          <th key={b.rangeHz} className="py-2 px-2 font-medium text-right whitespace-nowrap">
                            {b.rangeHz}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#262e3a]/70 font-mono-tabular">
                      {activeFeatures.channels.map((ch) => (
                        <tr key={ch.channel}>
                          <td className="py-2.5 pr-2 font-sans text-white font-medium whitespace-nowrap">
                            {ch.label}
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#f5a623]">
                            {ch.dominantFreqHz.toFixed(1)} Hz
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#c9d1d9]">
                            {ch.spectralCentroidHz.toFixed(1)} Hz
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#c9d1d9]">
                            {ch.kurtosis.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#c9d1d9]">
                            {ch.skewness.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#c9d1d9]">
                            {ch.crestFactor.toFixed(2)}
                          </td>
                          {ch.bandEnergies.map((ratio, bi) => (
                            <td key={bi} className="py-2.5 px-2 text-right text-[#e6edf3]">
                              {(ratio * 100).toFixed(1)}%
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Mode 3: Comparison & Graphs (existing verified ModelsView) */}
      {mode === 'compare' && <ModelsView />}
    </div>
  );
};
