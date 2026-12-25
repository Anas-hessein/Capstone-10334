import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Square,
  Wifi,
} from 'lucide-react';
import { PICO_ENDPOINTS, ShowcaseTabId } from '../../data/mpdsShowcaseData';
import {
  getPicoLiveData,
  getPicoStatus,
  isHttpsMixedContentBlocked,
  normalizePicoBaseUrl,
  PicoCaptureResult,
  PicoLiveSample,
  PicoStatus,
  postPicoCapture,
  postPicoReset,
  postPicoStart,
  postPicoStop,
  savePicoIp,
} from '../../utils/picoClient';

interface PicoControlViewProps {
  picoIp: string;
  onChangePicoIp: (ip: string) => void;
  lastCapture: PicoCaptureResult | null;
  onCaptureComplete: (result: PicoCaptureResult) => void;
  onNavigate: (tab: ShowcaseTabId) => void;
}

const MAX_HISTORY = 60;

export const PicoControlView: React.FC<PicoControlViewProps> = ({
  picoIp,
  onChangePicoIp,
  lastCapture,
  onCaptureComplete,
  onNavigate,
}) => {
  const [ipInput, setIpInput] = useState(picoIp);
  const [status, setStatus] = useState<PicoStatus | null>(null);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [liveRunning, setLiveRunning] = useState(false);
  const [history, setHistory] = useState<PicoLiveSample[]>([]);
  const pollRef = useRef<number | null>(null);

  const baseUrl = normalizePicoBaseUrl(ipInput);
  const mixedContentBlocked = isHttpsMixedContentBlocked(baseUrl);

  useEffect(() => {
    setIpInput(picoIp);
  }, [picoIp]);

  useEffect(() => {
    if (!liveRunning) {
      if (pollRef.current !== null) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
      return;
    }

    const poll = async () => {
      try {
        const sample = await getPicoLiveData(ipInput);
        setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), sample]);
        setConnected(true);
        setErrorMsg(null);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Lost connection while polling /data.'
        );
        setLiveRunning(false);
      }
    };

    void poll();
    pollRef.current = window.setInterval(() => void poll(), 1000);
    return () => {
      if (pollRef.current !== null) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [liveRunning, ipInput]);

  const handleConnect = async () => {
    const clean = ipInput.trim();
    savePicoIp(clean);
    onChangePicoIp(clean);
    setBusy('connect');
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const s = await getPicoStatus(clean);
      setStatus(s);
      setConnected(true);
      setInfoMsg(`Connected to Pico W at ${normalizePicoBaseUrl(clean)}.`);
      if (s.running) setLiveRunning(true);
    } catch (err) {
      setConnected(false);
      setStatus(null);
      const rawMsg = err instanceof Error ? err.message : 'Request failed.';
      setErrorMsg(
        mixedContentBlocked
          ? `Your browser blocked the local HTTP request (${rawMsg}). Open this site over local http:// on the same Wi-Fi network as the Pico W.`
          : `Could not reach ${normalizePicoBaseUrl(clean)}/status — ${rawMsg}. Check that the Pico W is powered on and on the same Wi-Fi.`
      );
    } finally {
      setBusy(null);
    }
  };

  const handleStartLive = async () => {
    setBusy('start');
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await postPicoStart(ipInput);
      setLiveRunning(true);
      setInfoMsg('Live 1 Hz reading started.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start live reading.');
    } finally {
      setBusy(null);
    }
  };

  const handleStopLive = async () => {
    setBusy('stop');
    setErrorMsg(null);
    try {
      await postPicoStop(ipInput);
      setLiveRunning(false);
      setInfoMsg('Live reading stopped.');
    } catch (err) {
      setLiveRunning(false);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to stop live reading.');
    } finally {
      setBusy(null);
    }
  };

  const handleCapture = async (sec: 3 | 5) => {
    setLiveRunning(false);
    setBusy(`capture-${sec}`);
    setErrorMsg(null);
    setInfoMsg(`Recording ${sec} s at 3,200 Hz (Wi-Fi pauses briefly during sampling)…`);
    try {
      const result = await postPicoCapture(ipInput, sec);
      onCaptureComplete(result);
      setInfoMsg(
        result.note ||
          `Captured ${result.durationSec} s (${result.filename}). Ready to analyze in Model & Testing.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : `Capture ${sec} s failed.`
      );
    } finally {
      setBusy(null);
    }
  };

  const handleReset = async () => {
    setBusy('reset');
    setErrorMsg(null);
    try {
      await postPicoReset(ipInput);
      setInfoMsg('Pico W flash captures cleared and heap freed (gc.collect).');
      const s = await getPicoStatus(ipInput).catch(() => null);
      if (s) setStatus(s);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setBusy(null);
    }
  };

  const renderSparkline = (
    values: number[],
    color: string,
    label: string,
    unit: string
  ) => {
    const w = 440;
    const h = 110;
    const pad = 12;
    const latest = values.length ? values[values.length - 1] : null;
    if (values.length < 2) {
      return (
        <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-4 space-y-2">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-slate-300 font-medium">{label}</span>
            <span className="font-mono-tabular text-slate-500">
              {latest !== null ? `${latest.toFixed(3)} ${unit}` : 'Waiting for live samples'}
            </span>
          </div>
          <div className="h-[88px] rounded-[4px] border border-dashed border-[#262e3a] bg-[#0e1117] flex items-center justify-center text-[11px] text-[#6e7681]">
            Start live reading on the Pico W network to plot samples
          </div>
        </div>
      );
    }
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 0.1;
    const pts = values
      .map((v, i) => {
        const x = pad + (i / (values.length - 1)) * (w - pad * 2);
        const y = h - pad - ((v - min) / span) * (h - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return (
      <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-4 space-y-2">
        <div className="flex items-baseline justify-between text-xs">
          <span className="text-[#c9d1d9] font-medium">{label}</span>
          <span className="font-mono-tabular font-semibold" style={{ color }}>
            {latest!.toFixed(3)} {unit}
          </span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto bg-[#0e1117] rounded-[3px] border border-[#262e3a]">
          <polyline
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={pts}
          />
        </svg>
        <div className="flex justify-between text-[10px] font-mono-tabular text-slate-500">
          <span>Min {min.toFixed(3)}</span>
          <span>Max {max.toFixed(3)}</span>
          <span>{values.length} samples</span>
        </div>
      </div>
    );
  };

  const latestSample = history.length ? history[history.length - 1] : null;
  const motorOffAlarm = latestSample ? !latestSample.motor_on : false;

  return (
    <div className="mx-auto max-w-[1120px] px-5 md:px-9 py-8 md:py-10 space-y-8">
      <header className="ind-hero space-y-2">
        <p className="ind-kicker">PAGE 04 / HARDWARE CONTROL</p>
        <h1 className="text-3xl md:text-[34px] font-bold tracking-tight text-white leading-tight">
          Pico W Control Panel
        </h1>
        <p className="text-sm text-[#8b949e] max-w-3xl leading-relaxed">
          Start or stop the 1 Hz live reading, trigger synchronized 3 s or 5 s captures at
          3,200 Hz, inspect device health, and pass recorded CSV data straight into Model
          &amp; Testing.
        </p>
      </header>

      {/* Honest HTTPS Mixed-Content Banner when accessed over https:// */}
      {mixedContentBlocked && (
        <div className="ind-note-warn flex items-start gap-3 text-xs md:text-[13px] leading-relaxed">
          <AlertTriangle className="h-4 w-4 text-[#f5a623] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#f5a623]">
              HTTPS page trying to reach local HTTP Pico W
            </p>
            <p className="text-[#f9e4bd]/90">
              Modern browsers block <code className="font-mono-tabular text-xs">{baseUrl}</code>{' '}
              requests when this page is served over <code className="font-mono-tabular text-xs">https://</code>.
              For direct live hardware control, open the built site locally over{' '}
              <code className="font-mono-tabular text-xs">http://</code> on the same Wi-Fi
              hotspot as the Pico W (or use the saved IP shown on the 1.3&quot; OLED).
            </p>
          </div>
        </div>
      )}

      {/* Connection Bar */}
      <section className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-5 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[220px] space-y-1.5">
            <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Wifi className="h-3.5 w-3.5 text-amber-400" />
              Pico W IP Address (from OLED display)
            </span>
            <input
              type="text"
              value={ipInput}
              onChange={(e) => setIpInput(e.target.value)}
              placeholder="10.190.9.190"
              className="w-full rounded-[4px] border border-white/15 bg-[#0e1116] px-3.5 py-2 text-sm font-mono-tabular text-white focus:border-amber-500 focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => void handleConnect()}
            disabled={busy !== null}
            className="inline-flex items-center gap-2 rounded-[4px] bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy === 'connect' ? 'animate-spin' : ''}`} />
            Connect / refresh
          </button>
          <div className="flex items-center gap-2 px-3 py-2 rounded-[4px] border border-[#262e3a] bg-[#0e1117] text-xs font-mono-tabular">
            <span
              className={`h-2 w-2 rounded-full ${
                connected ? 'bg-emerald-400' : 'bg-slate-500'
              }`}
            />
            <span className={connected ? 'text-emerald-300' : 'text-slate-400'}>
              {connected ? 'Connected' : 'Standby'}
            </span>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-[4px] border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/8">
          <button
            type="button"
            onClick={() => void handleStartLive()}
            disabled={busy !== null || liveRunning}
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-emerald-500/20 border border-emerald-500/40 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-50 transition-colors"
          >
            <Play className="h-3.5 w-3.5" />
            Start live
          </button>
          <button
            type="button"
            onClick={() => void handleStopLive()}
            disabled={busy !== null && busy !== 'stop'}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/15 bg-[#0e1116] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 transition-colors"
          >
            <Square className="h-3.5 w-3.5" />
            Stop
          </button>
          <span className="h-5 w-px bg-white/10 hidden sm:block" />
          <button
            type="button"
            onClick={() => void handleCapture(3)}
            disabled={busy !== null}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 disabled:opacity-50 transition-colors"
          >
            <Radio className="h-3.5 w-3.5" />
            {busy === 'capture-3' ? 'Capturing 3 s…' : 'Capture 3 s'}
          </button>
          <button
            type="button"
            onClick={() => void handleCapture(5)}
            disabled={busy !== null}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-amber-500/30 bg-[#0e1116] px-3.5 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/15 disabled:opacity-50 transition-colors"
          >
            <Activity className="h-3.5 w-3.5" />
            {busy === 'capture-5' ? 'Capturing 5 s…' : 'Capture 5 s'}
          </button>
          <button
            type="button"
            onClick={() => void handleReset()}
            disabled={busy !== null}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/15 bg-[#0e1116] px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 disabled:opacity-50 transition-colors ml-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset heap
          </button>
        </div>
      </section>

      {/* Device Health Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {[
          { label: 'State', value: liveRunning ? 'LIVE 1 Hz' : (status?.state ?? 'Idle') },
          { label: 'Wi-Fi RSSI', value: typeof status?.rssi === 'number' ? `${status.rssi} dBm` : '—' },
          {
            label: 'Free RAM',
            value: typeof status?.free_ram === 'number' ? `${Math.round(status.free_ram / 1024)} KB` : '—',
          },
          {
            label: 'Max Capture',
            value: typeof status?.max_capture_s === 'number' ? `${status.max_capture_s} s` : '3 s (guaranteed)',
          },
          {
            label: 'Motor Status',
            value: latestSample ? (motorOffAlarm ? 'Motor Off (< 1 A)' : 'Running') : '—',
          },
        ].map((item) => (
          <div key={item.label} className="rounded-[4px] border border-[#262e3a] bg-[#161b22] px-4 py-3.5 space-y-1">
            <p className="text-[11px] font-mono-tabular text-slate-400">{item.label}</p>
            <p className="text-base font-semibold text-white font-mono-tabular">{item.value}</p>
          </div>
        ))}
      </section>

      {/* Last Capture Handoff */}
      {lastCapture && (
        <section className="ind-note-ok flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="ind-tag" style={{ color: '#4cc38a' }}>
              LAST PICO CAPTURE READY
            </p>
            <p className="text-sm text-white font-medium">
              {lastCapture.filename} · {lastCapture.durationSec} s capture cached in session
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('models')}
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#4cc38a] px-4 py-2 text-xs font-semibold text-[#0e1117] hover:bg-[#62d19b] transition-colors"
          >
            Analyze in Model &amp; Testing
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      {/* Live Charts */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold text-white">Live 1 Hz Sensor Streams</h2>
          <span className="text-xs font-mono-tabular text-slate-400">
            Rolling 60-second window · 1.0 A motor-off threshold
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderSparkline(history.map((s) => s.current_a), '#F5A623', 'Motor Current (SCT-013)', 'A')}
          {renderSparkline(history.map((s) => s.amag_g), '#4CC38A', 'Vibration Magnitude |a|', 'g')}
          {renderSparkline(history.map((s) => s.ax_g), '#5EA8FF', 'Vibration X-Axis (ax_g)', 'g')}
          {renderSparkline(history.map((s) => s.az_g), '#F05A5A', 'Vibration Z-Axis (az_g)', 'g')}
        </div>
      </section>

      {/* Firmware API Reference Table */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-white">Pico W HTTP Endpoint Reference</h2>
          <p className="text-xs text-slate-400">
            Served directly on port 80 by the Raspberry Pi Pico W firmware (<code className="font-mono-tabular text-slate-300">main.py</code>).
          </p>
        </div>
        <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[#262e3a] text-xs text-[#8b949e]">
                <th className="py-3 px-5 font-medium">Method</th>
                <th className="py-3 px-5 font-medium">Endpoint</th>
                <th className="py-3 px-5 font-medium">Purpose</th>
                <th className="py-3 px-5 font-medium">Firmware Behavior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-xs">
              {PICO_ENDPOINTS.map((ep) => (
                <tr key={ep.path}>
                  <td className="py-3 px-5 font-mono-tabular">
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                        ep.method === 'GET'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {ep.method}
                    </span>
                  </td>
                  <td className="py-3 px-5 font-mono-tabular text-white whitespace-nowrap">
                    {ep.path}
                  </td>
                  <td className="py-3 px-5 text-slate-200 whitespace-nowrap">
                    {ep.purpose}
                  </td>
                  <td className="py-3 px-5 text-slate-400 leading-relaxed">
                    {ep.behavior}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
