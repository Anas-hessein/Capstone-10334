import React from 'react';
import { ArrowRight, Box, Cpu } from 'lucide-react';
import {
  ADXL345_CALIBRATION,
  OPERATING_MODES,
  PICO_ENDPOINTS,
  POWER_CONSUMPTION,
  RESPONSE_TIMES_S,
  SCT013_ZERO_CALIBRATION,
  ShowcaseTabId,
  SIGNAL_PIPELINE_STEPS,
  TARGET_FAULTS,
} from '../../data/mpdsShowcaseData';

interface PrototypeViewProps {
  onNavigate: (tab: ShowcaseTabId) => void;
  onOpenCircuit: () => void;
}

export const PrototypeView: React.FC<PrototypeViewProps> = ({
  onNavigate,
  onOpenCircuit,
}) => {
  const meanResponse =
    RESPONSE_TIMES_S.reduce((sum, v) => sum + v, 0) / RESPONSE_TIMES_S.length;
  const minResponse = Math.min(...RESPONSE_TIMES_S);
  const maxResponse = Math.max(...RESPONSE_TIMES_S);

  // SVG dimensions for ADXL345 dumbbell calibration plot
  const adxlMin = 0.9;
  const adxlMax = 1.1;
  const adxlX = (val: number) => 170 + ((val - adxlMin) / (adxlMax - adxlMin)) * 340;

  // SVG dimensions for SCT-013 zero-current plot
  const sctMax = 0.16;
  const sctX = (val: number) => 60 + (val / sctMax) * 440;

  // SVG dimensions for 8-run response time chart
  const rtW = 640;
  const rtH = 224;
  const rtPadL = 56;
  const rtPadR = 24;
  const rtPlotInsetX = 24;
  const rtPadT = 26;
  const rtPadB = 34;
  const rtMinY = 1;
  const rtMaxY = 6.4;
  const rtX = (idx: number) =>
    rtPadL +
    rtPlotInsetX +
    (idx / (RESPONSE_TIMES_S.length - 1)) * (rtW - rtPadL - rtPadR - rtPlotInsetX * 2);
  const rtY = (val: number) =>
    rtPadT + ((rtMaxY - val) / (rtMaxY - rtMinY)) * (rtH - rtPadT - rtPadB);
  const rtPolyline = RESPONSE_TIMES_S.map((v, i) => `${rtX(i).toFixed(1)},${rtY(v).toFixed(1)}`).join(' ');

  return (
    <div className="mx-auto max-w-[1120px] px-5 md:px-9 py-8 md:py-10 space-y-10">
      {/* Header matching setup_page() */}
      <header className="ind-hero flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="ind-kicker">PAGE 01 / HARDWARE &amp; SENSING CHAIN</p>
          <h1 className="text-3xl md:text-[34px] font-bold tracking-tight text-white leading-tight">
            The Prototype &amp; Pico W Rig
          </h1>
          <p className="text-sm text-[#8b949e] leading-relaxed">
            A low-cost clip-on sensing rig built on a Raspberry Pi Pico W that listens
            to motor current and triaxial vibration together, turning 3 seconds of
            synchronized behavior into diagnostic evidence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCircuit}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#344052] bg-[#0e1117] px-3.5 py-2 text-xs font-medium text-[#e6edf3] hover:border-[#f5a623] transition-colors whitespace-nowrap"
          >
            <Cpu className="h-3.5 w-3.5 text-[#f5a623]" />
            Circuit Diagram
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cad')}
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#f5a623] px-3.5 py-2 text-xs font-semibold text-[#0e1117] hover:bg-[#fbbf4c] transition-colors whitespace-nowrap"
          >
            <Box className="h-3.5 w-3.5" />
            Open 3D CAD
          </button>
        </div>
      </header>

      {/* Bench Specs Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { value: 'SCT-013', label: 'Current Sensor', detail: 'Split-core 100 A / 50 mA via 3.5 mm AUX' },
          { value: 'ADXL345', label: '3-Axis Accelerometer', detail: 'SPI (GP0–GP3, CS GP1) · ±X, Y, Z axes' },
          { value: 'Pico W', label: 'Edge Controller', detail: 'Synchronized 3,200 Hz capture + Wi-Fi' },
          { value: '1.3" OLED', label: 'On-Site Readout', detail: 'Live RMS values, IP address & waveforms' },
        ].map((item) => (
          <div key={item.label} className="ind-metric">
            <div className="font-mono-tabular text-[10px] font-semibold tracking-[0.14em] uppercase text-[#8b949e]">
              {item.label}
            </div>
            <div className="mt-1 text-xl font-bold text-white font-mono-tabular">
              {item.value}
            </div>
            <div className="mt-1 text-[11px] text-[#8b949e] leading-snug">{item.detail}</div>
          </div>
        ))}
      </section>

      {/* Purpose & Three Target Faults */}
      <section className="space-y-6">
        <div className="space-y-1.5 max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            Catch Mechanical Faults Before Breakdown
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Bearings, rotor balance, and shaft alignment are three of the most common
            sources of industrial motor failure. Measuring current and vibration on the
            same clock lets the classifier distinguish each fault signature directly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TARGET_FAULTS.map((fault) => (
            <div
              key={fault.id}
              className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-2.5"
              style={{ borderTopWidth: '3px', borderTopColor: fault.accentHex }}
            >
              <p
                className="text-[11px] font-mono-tabular font-semibold tracking-wider"
                style={{ color: fault.accentHex }}
              >
                {fault.tag}
              </p>
              <h3 className="text-base font-semibold text-white">{fault.title}</h3>
              <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
                {fault.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Two Signals, One Time Base + Operating Modes */}
      <section className="space-y-6">
        <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-5">
          <div className="space-y-2 max-w-3xl">
            <p className="text-[11px] font-mono-tabular font-semibold tracking-wider text-amber-400">
              SENSING CHAIN
            </p>
            <h2 className="text-xl font-semibold text-white">
              Two Signals, One Time Base
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              The SCT-013 current transformer feeds a burden resistor and 1.675 V bias
              circuit into the Pico W ADC, while the ADXL345 accelerometer is read over
              SPI. During each capture, the microcontroller reads the ADC once per
              acceleration sample so both share an identical 3,200 Hz grid stored as five
              columns:{' '}
              <code className="font-mono-tabular text-xs text-amber-300 bg-white/5 px-1.5 py-0.5 rounded">
                t_s, current_a, ax_g, ay_g, az_g
              </code>
              .
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
            {SIGNAL_PIPELINE_STEPS.map((step) => (
              <div
                key={`proto-${step.index}`}
                className="rounded-[4px] border border-[#262e3a] bg-[#0e1117] p-4 space-y-1"
              >
                <span className="text-[11px] font-mono-tabular text-amber-400">
                  {step.index}
                </span>
                <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                <p className="text-xs text-slate-400 leading-snug">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {OPERATING_MODES.map((mode) => (
            <div
              key={mode.id}
              className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-4"
              style={{ borderTopWidth: '3px', borderTopColor: mode.accentHex }}
            >
              <div className="space-y-1.5">
                <p
                  className="text-[11px] font-mono-tabular font-semibold tracking-wider"
                  style={{ color: mode.accentHex }}
                >
                  {mode.tag}
                </p>
                <h3 className="text-lg font-semibold text-white">{mode.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {mode.description}
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-300 border-t border-white/8 pt-3.5">
                {mode.specs.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: mode.accentHex }}
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Sensor Calibration Plots (Exact Verified Handout Values) */}
      <section className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            Sensor Calibration Results
          </h2>
          <p className="text-sm text-slate-400">
            Measured before-and-after bench calibration for both the ADXL345 triaxial
            accelerometer and the SCT-013 current transformer zero-current baseline.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* ADXL345 6-position static calibration */}
          <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-5 md:p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">
                ADXL345 Static Gravity Calibration (6 Positions)
              </h3>
              <p className="text-xs text-slate-400">
                Before: 0.9256–1.0663 g (up to +6.6% / −7.4%) → After: 1.0000 g everywhere
              </p>
            </div>
            <div className="overflow-x-auto">
              <svg
                viewBox="0 0 600 260"
                className="w-full h-auto min-w-[460px]"
                role="img"
                aria-label="ADXL345 calibration before and after across six orientations"
              >
                {/* Reference ticks */}
                {[0.9, 0.95, 1.0, 1.05, 1.1].map((tick) => {
                  const x = adxlX(tick);
                  const isIdeal = tick === 1.0;
                  return (
                    <g key={tick}>
                      <line
                        x1={x}
                        y1={24}
                        x2={x}
                        y2={224}
                        stroke={isIdeal ? '#4CC38A' : 'rgba(255,255,255,0.08)'}
                        strokeDasharray={isIdeal ? '4 4' : undefined}
                        strokeWidth={isIdeal ? 1.5 : 1}
                      />
                      <text
                        x={x}
                        y={244}
                        textAnchor="middle"
                        fill={isIdeal ? '#4CC38A' : '#94a3b8'}
                        fontSize="11"
                        fontFamily="ui-monospace, monospace"
                      >
                        {tick.toFixed(2)}g
                      </text>
                    </g>
                  );
                })}
                <text
                  x={adxlX(1.0)}
                  y={15}
                  textAnchor="middle"
                  fill="#4CC38A"
                  fontSize="10"
                  fontWeight="600"
                >
                  Ideal 1.000 g
                </text>

                {ADXL345_CALIBRATION.map((row, idx) => {
                  const y = 44 + idx * 32;
                  const bx = adxlX(row.beforeG);
                  const ax = adxlX(row.afterG);
                  return (
                    <g key={row.position}>
                      <text
                        x={160}
                        y={y + 4}
                        textAnchor="end"
                        fill="#cbd5e1"
                        fontSize="11"
                      >
                        {row.position}
                      </text>
                      <line
                        x1={bx}
                        y1={y}
                        x2={ax}
                        y2={y}
                        stroke="rgba(148,163,184,0.6)"
                        strokeWidth="2"
                      />
                      <circle cx={bx} cy={y} r={5} fill="#F5A623" />
                      <circle cx={ax} cy={y} r={5} fill="#5EA8FF" />
                      <text
                        x={526}
                        y={y + 4}
                        textAnchor="start"
                        fill="#94a3b8"
                        fontSize="10"
                        fontFamily="ui-monospace, monospace"
                      >
                        {row.errorBeforePct > 0 ? '+' : ''}
                        {row.errorBeforePct.toFixed(1)}% → 0.0%
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F5A623]" />
                Before calibration
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#5EA8FF]" />
                After gain + offset correction
              </span>
            </div>
          </div>

          {/* SCT-013 Zero-Current Noise Floor Calibration */}
          <div className="rounded-[4px] border border-[#262e3a] bg-[#161b22] p-5 md:p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">
                SCT-013 Zero-Current Calibration (12 Windows)
              </h3>
              <p className="text-xs text-slate-400">
                Before: 0.079–0.101 A (mean 0.087 A) → After bias + noise gate: 0.000 A in all 12
              </p>
            </div>
            <div className="overflow-x-auto">
              <svg
                viewBox="0 0 600 260"
                className="w-full h-auto min-w-[460px]"
                role="img"
                aria-label="SCT-013 zero-current readings before and after calibration across 12 windows"
              >
                {/* Noise floor shading */}
                <rect
                  x={sctX(0)}
                  y={24}
                  width={sctX(0.075) - sctX(0)}
                  height={202}
                  fill="rgba(245,166,35,0.08)"
                />
                {/* Vertical reference lines */}
                {[
                  { v: 0, label: '0.00 A', color: '#4CC38A', top: 'True 0.000 A' },
                  { v: 0.075, label: '0.075 A', color: '#F5A623', top: 'Noise floor' },
                  { v: 0.15, label: '0.150 A', color: '#F05A5A', top: 'Gate 2× noise' },
                ].map((ref) => {
                  const x = sctX(ref.v);
                  return (
                    <g key={ref.v}>
                      <line
                        x1={x}
                        y1={24}
                        x2={x}
                        y2={226}
                        stroke={ref.color}
                        strokeDasharray="4 4"
                        strokeWidth={1.25}
                      />
                      <text
                        x={x}
                        y={15}
                        textAnchor="middle"
                        fill={ref.color}
                        fontSize="10"
                        fontWeight="600"
                      >
                        {ref.top}
                      </text>
                      <text
                        x={x}
                        y={244}
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="11"
                        fontFamily="ui-monospace, monospace"
                      >
                        {ref.label}
                      </text>
                    </g>
                  );
                })}

                {SCT013_ZERO_CALIBRATION.map((row, idx) => {
                  const y = 36 + idx * 16;
                  const bx = sctX(row.beforeA);
                  const ax = sctX(row.afterA);
                  return (
                    <g key={row.windowLabel}>
                      <text
                        x={48}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="#94a3b8"
                        fontSize="10"
                        fontFamily="ui-monospace, monospace"
                      >
                        {row.windowLabel}
                      </text>
                      <line
                        x1={ax}
                        y1={y}
                        x2={bx}
                        y2={y}
                        stroke="rgba(148,163,184,0.45)"
                        strokeWidth="1.5"
                      />
                      <circle cx={bx} cy={y} r={3.5} fill="#F5A623" />
                      <circle cx={ax} cy={y} r={3.5} fill="#5EA8FF" />
                      <text
                        x={516}
                        y={y + 3.5}
                        textAnchor="start"
                        fill="#94a3b8"
                        fontSize="9.5"
                        fontFamily="ui-monospace, monospace"
                      >
                        {row.beforeA.toFixed(3)} → 0.000 A
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <p className="text-[11px] font-mono-tabular text-slate-400">
              Bias 33,273.6 counts (1.675 V) · Noise 74.2 counts RMS · Sensitivity 0.0010078 A/count
            </p>
          </div>
        </div>
      </section>

      {/* Response Time & Power Consumption */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Measured Fault Response Time (8 Runs)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                End-to-end capture and inference latency timed on the bench
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono-tabular text-slate-300">
              <span>
                Mean <strong className="text-amber-400">{meanResponse.toFixed(2)} s</strong>
              </span>
              <span>Min {minResponse.toFixed(2)} s</span>
              <span>Max {maxResponse.toFixed(2)} s</span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${rtW} ${rtH}`}
            className="w-full h-auto"
            role="img"
            aria-label="Response time across 8 measured bench runs"
          >
            {[2, 3, 4, 5, 6].map((tick) => {
              const y = rtY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={rtPadL}
                    y1={y}
                    x2={rtW - rtPadR}
                    y2={y}
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth={1}
                  />
                  <text
                    x={rtPadL - 10}
                    y={y + 4}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="11"
                    fontFamily="ui-monospace, monospace"
                  >
                    {tick}s
                  </text>
                </g>
              );
            })}

            {/* Mean line */}
            <line
              x1={rtPadL}
              y1={rtY(meanResponse)}
              x2={rtW - rtPadR}
              y2={rtY(meanResponse)}
              stroke="#F5A623"
              strokeDasharray="5 5"
              strokeWidth={1.25}
              opacity={0.75}
            />

            <polyline
              fill="none"
              stroke="#5EA8FF"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              points={rtPolyline}
            />

            {RESPONSE_TIMES_S.map((val, idx) => {
              const cx = rtX(idx);
              const cy = rtY(val);
              return (
                <g key={idx}>
                  <circle cx={cx} cy={cy} r={4.5} fill="#0e1116" stroke="#5EA8FF" strokeWidth={2.5} />
                  <text
                    x={cx}
                    y={cy - 11}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="10.5"
                    fontFamily="ui-monospace, monospace"
                  >
                    {val.toFixed(2)}
                  </text>
                  <text
                    x={cx}
                    y={rtH - 12}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="11"
                    fontFamily="ui-monospace, monospace"
                  >
                    Run {idx + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-5 rounded-[4px] border border-[#262e3a] bg-[#161b22] p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Power Consumption Breakdown
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Measured on 3.3 V rail · continuous 1-hour battery validation
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#262e3a] text-[#8b949e]">
                  <th className="py-2.5 pr-2 font-medium">Component</th>
                  <th className="py-2.5 px-2 font-medium text-right">Current</th>
                  <th className="py-2.5 pl-2 font-medium text-right">Power</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {POWER_CONSUMPTION.map((row) => (
                  <tr
                    key={row.component}
                    className={row.isTotal ? 'bg-white/[0.03] font-semibold' : undefined}
                  >
                    <td className="py-2.5 pr-2 text-slate-200">{row.component}</td>
                    <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-300 whitespace-nowrap">
                      {row.currentMa}
                    </td>
                    <td
                      className={`py-2.5 pl-2 text-right font-mono-tabular whitespace-nowrap ${
                        row.isTotal ? 'text-amber-400' : 'text-slate-200'
                      }`}
                    >
                      {row.powerW}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Pico W Read-Only Wi-Fi Protocol Reference */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Pico W On-Device HTTP Protocol
            </h2>
            <p className="text-sm text-slate-400">
              During live bench demonstrations, the Raspberry Pi Pico W hosts these local
              2.4 GHz Wi-Fi endpoints directly from firmware (<code className="font-mono-tabular text-xs text-slate-300">main.py</code>).
              Shown here as a read-only architecture reference.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('pico')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
            >
              Open Pico W Control
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('models')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              See Model Results
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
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
            <tbody className="divide-y divide-white/8 text-xs md:text-sm">
              {PICO_ENDPOINTS.map((ep) => (
                <tr key={ep.path}>
                  <td className="py-3.5 px-5 font-mono-tabular">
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
                  <td className="py-3.5 px-5 font-mono-tabular text-white whitespace-nowrap">
                    {ep.path}
                  </td>
                  <td className="py-3.5 px-5 text-slate-200 whitespace-nowrap">
                    {ep.purpose}
                  </td>
                  <td className="py-3.5 px-5 text-slate-400 text-xs leading-relaxed">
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
