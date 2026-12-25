import React from 'react';
import { X, Download, Check } from 'lucide-react';
import {
  EnclosureSpec,
  FitmentReport,
  InfillPercent,
  LayerHeightMm,
  LID_PRINT_PRESETS,
  LidPrintPreset,
  SensorWallSide,
  WALL_THICKNESS_PRESETS,
  WallThicknessPreset,
} from '../cad/enclosureSpec';
import { MeshIntegrityReport } from '../cad/stlExporter';
export type ExportTarget = 'body' | 'lid' | 'print-bed' | 'full-stl' | 'full-glb';

export type StlFormat = 'binary' | 'ascii';

interface SpecSheetModalProps {
  open: boolean;
  onClose: () => void;
  spec: EnclosureSpec;
  fitment: FitmentReport;
  bodyIntegrity: MeshIntegrityReport;
  lidIntegrity: MeshIntegrityReport;
  stlFormat: StlFormat;
  onChangeStlFormat: (fmt: StlFormat) => void;
  onToggleHeatSetInserts: (useInserts: boolean) => void;
  onChangeSensorSide: (side: SensorWallSide) => void;
  onChangeWallPreset: (preset: WallThicknessPreset) => void;
  onChangeLidPreset: (preset: LidPrintPreset) => void;
  onChangeInfill: (infill: InfillPercent) => void;
  onChangeLayerHeight: (layerHeight: LayerHeightMm) => void;
  onToggleHw373LidPort: (enabled: boolean) => void;
  onExportModel: (target: ExportTarget) => void;
  exportingGlb?: boolean;
}

export const SpecSheetModal: React.FC<SpecSheetModalProps> = ({
  open,
  onClose,
  spec,
  fitment,
  bodyIntegrity,
  lidIntegrity,
  stlFormat,
  onChangeStlFormat,
  onToggleHeatSetInserts,
  onChangeSensorSide,
  onChangeWallPreset,
  onChangeLidPreset,
  onChangeInfill,
  onChangeLayerHeight,
  onToggleHw373LidPort,
  onExportModel,
  exportingGlb = false,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spec-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl border border-white/12 bg-[#161920] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 id="spec-modal-title" className="text-lg font-semibold text-white">
              Enclosure Engineering Specification & STL Diagnostics
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
              {spec.outerWidth} × {spec.outerDepth} × {fitment.totalOuterHeightMm} mm · 400-Pin Breadboard + Pico W + HW-373 + 18650 Holder · 2× Lateral Sensor Ports
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close specifications"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/8 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Dimensional Summary */}
          <section>
            <h3 className="text-sm font-semibold text-slate-200 mb-3">
              01. Mechanical Dimensions & Features
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg border border-white/10 bg-[#1c2029] p-3">
                <div className="text-slate-400">Box Envelope</div>
                <div className="mt-1 text-sm font-semibold text-white font-mono-tabular">
                  {spec.outerWidth} × {spec.outerDepth} × {fitment.totalOuterHeightMm} mm
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#1c2029] p-3">
                <div className="text-slate-400">With Mounting Ears</div>
                <div className="mt-1 text-sm font-semibold text-white font-mono-tabular">
                  {fitment.totalSpanWithFlangesMm} × {spec.outerDepth} × {fitment.totalOuterHeightMm} mm
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#1c2029] p-3">
                <div className="text-slate-400">Internal Cavity</div>
                <div className="mt-1 text-sm font-semibold text-white font-mono-tabular">
                  {fitment.cavityWidthMm} × {fitment.cavityDepthMm} × {fitment.cavityHeightMm} mm
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#1c2029] p-3">
                <div className="text-slate-400">Wall / Lid / Floor</div>
                <div className="mt-1 text-sm font-semibold text-white font-mono-tabular">
                  {spec.wallThickness} / {spec.lidHeight} / {spec.floorThickness} mm
                </div>
              </div>
            </div>
          </section>

          {/* Internal Fitment Table */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-200">
                02. Internal Component Fitment Verification
              </h3>
              <span className="text-xs text-emerald-400 flex items-center gap-1.5 font-medium">
                <Check className="h-3.5 w-3.5" />
                {fitment.allComponentsFit ? 'All components clear walls' : 'Clearance warning'}
              </span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#1c2029] text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Component</th>
                    <th className="px-4 py-2.5 font-medium">Footprint (mm)</th>
                    <th className="px-4 py-2.5 font-medium">Min Wall Clearance</th>
                    <th className="px-4 py-2.5 font-medium">Fit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8 text-slate-200">
                  {fitment.components.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-2.5 font-medium">{c.name}</td>
                      <td className="px-4 py-2.5 font-mono-tabular text-slate-300">
                        {c.dimensionsMm[0]} × {c.dimensionsMm[2]} × {c.dimensionsMm[1]}
                      </td>
                      <td className="px-4 py-2.5 font-mono-tabular text-slate-300">
                        {c.minWallClearanceMm} mm
                      </td>
                      <td className="px-4 py-2.5 text-emerald-400 font-medium">
                        {c.fitsInsideCavity ? 'Verified' : 'Tight'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-400 mt-2 font-mono-tabular">
              Lateral Sensor Probes ({spec.sensorSide} wall, {fitment.sensorHoleCenterDistanceMm} mm M12×1.5 pitch):{' '}
              {fitment.probes.map((p) => `${p.glandPort} ${p.name}`).join(' · ')}
            </p>
            <p className="text-xs text-slate-400 mt-1 font-mono-tabular">
              Lid HW-373 USB-C Charging Slot:{' '}
              {spec.lidHw373PortEnabled
                ? `${spec.hw373PortWidth} × ${spec.hw373PortDepth} mm chamfered slot at X=+${spec.hw373PortX}, Z=${spec.hw373PortZ} mm (Body unchanged — compatible with already-printed Body)`
                : 'Disabled (Solid Lid)'}
            </p>
          </section>

          {/* Mesh Watertightness & Printability */}
          <section>
            <h3 className="text-sm font-semibold text-slate-200 mb-3">
              03. Manifold Mesh & 3D Printing Diagnostics
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-white/10 bg-[#1c2029] p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">Part 1: Body + Lateral Ports</span>
                  <span className="text-emerald-400 font-medium">
                    {bodyIntegrity.isWatertight ? 'Watertight Manifold' : 'Open Edges'}
                  </span>
                </div>
                <div className="text-slate-400 font-mono-tabular">
                  Bounds: {bodyIntegrity.boundsMm.width} × {bodyIntegrity.boundsMm.depth} ×{' '}
                  {bodyIntegrity.boundsMm.height} mm
                </div>
                <div className="text-slate-400 font-mono-tabular">
                  Triangles: {bodyIntegrity.triangleCount.toLocaleString()} · Boundary edges:{' '}
                  {bodyIntegrity.boundaryEdgeCount}
                </div>
                <div className="text-slate-400 font-mono-tabular">
                  Solid Volume: {bodyIntegrity.volumeCm3} cm³ · Est. PLA:{' '}
                  {bodyIntegrity.estimatedMassGrams} g · ~{(bodyIntegrity.estimatedPrintMinutes / 60).toFixed(1)}h print
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#1c2029] p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">Part 2: Windowed & M3 Lid</span>
                  <span className="text-emerald-400 font-medium">
                    {lidIntegrity.isWatertight ? 'Watertight Manifold' : 'Open Edges'}
                  </span>
                </div>
                <div className="text-slate-400 font-mono-tabular">
                  Bounds: {lidIntegrity.boundsMm.width} × {lidIntegrity.boundsMm.depth} ×{' '}
                  {lidIntegrity.boundsMm.height} mm
                </div>
                <div className="text-slate-400 font-mono-tabular">
                  Triangles: {lidIntegrity.triangleCount.toLocaleString()} · Boundary edges:{' '}
                  {lidIntegrity.boundaryEdgeCount}
                </div>
                <div className="text-slate-400 font-mono-tabular">
                  Solid Volume: {lidIntegrity.volumeCm3} cm³ · Est. PLA:{' '}
                  {lidIntegrity.estimatedMassGrams} g ·{' '}
                  {lidIntegrity.estimatedPrintMinutes >= 60
                    ? `~${(lidIntegrity.estimatedPrintMinutes / 60).toFixed(1)}h (${lidIntegrity.estimatedPrintMinutes}m) print`
                    : `~${lidIntegrity.estimatedPrintMinutes}m print`}
                </div>
                <div className="text-emerald-300/90 font-mono-tabular">
                  STL Orientation: Flipped face-down at Z=0 (0 supports)
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-2 font-mono-tabular">
              Active Slicer Profile: {spec.layerHeightMm.toFixed(2)} mm layer height · {spec.infillPercent}% gyroid/lightning infill · 3 solid perimeters (prints sturdy without brittle thin-shell flex)
            </p>
          </section>

          {/* CAD Export & Fastener Options */}
          <section className="flex flex-col gap-4 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <div className="text-xs text-slate-400 mb-1.5">Lid Print Target (Keeps Body Fit)</div>
                <div className="inline-flex rounded-lg bg-[#111317] p-1 border border-white/10">
                  {(['fast-1h', 'sturdy-1_5h', 'heavy-2h'] as LidPrintPreset[]).map((key) => {
                    const p = LID_PRINT_PRESETS[key];
                    const active = Math.abs(spec.lidHeight - p.lidHeight) < 0.05;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onChangeLidPreset(key)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1.5">Shell Thickness</div>
                <div className="inline-flex rounded-lg bg-[#111317] p-1 border border-white/10">
                  {(['fast', 'slim', 'medium'] as WallThicknessPreset[]).map((key) => {
                    const p = WALL_THICKNESS_PRESETS[key];
                    const active = Math.abs(spec.wallThickness - p.wallThickness) < 0.05;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onChangeWallPreset(key)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1.5">Infill Filling</div>
                <div className="inline-flex rounded-lg bg-[#111317] p-1 border border-white/10">
                  {([10, 15, 25] as InfillPercent[]).map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => onChangeInfill(pct)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        spec.infillPercent === pct
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {pct === 10 ? '10% Light' : pct === 15 ? '15% Balanced' : '25% Strong'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1.5">Layer Height</div>
                <div className="inline-flex rounded-lg bg-[#111317] p-1 border border-white/10">
                  {([0.28, 0.24, 0.2] as LayerHeightMm[]).map((lh) => (
                    <button
                      key={lh}
                      type="button"
                      onClick={() => onChangeLayerHeight(lh)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        Math.abs(spec.layerHeightMm - lh) < 0.005
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {lh === 0.28 ? '0.28 mm Fast' : `${lh.toFixed(2)} mm`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1.5">2× Lateral Sensor Wall</div>
                <div className="inline-flex rounded-lg bg-[#111317] p-1 border border-white/10">
                  {(['rear', 'right', 'left'] as SensorWallSide[]).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => onChangeSensorSide(side)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                        spec.sensorSide === side
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {side === 'rear' ? 'Top Wall (-Z)' : side === 'right' ? 'Right (+X)' : 'Left (-X)'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1.5">Corner Boss Bore</div>
                <div className="inline-flex rounded-lg bg-[#111317] p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => onToggleHeatSetInserts(false)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      !spec.useHeatSetInserts
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    M3 Direct Tap (Ø2.8)
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleHeatSetInserts(true)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      spec.useHeatSetInserts
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    M3 Heat Insert (Ø4.0)
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1.5">Lid HW-373 Charging Port</div>
                <div className="inline-flex rounded-lg bg-[#111317] p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => onToggleHw373LidPort(true)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      spec.lidHw373PortEnabled
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    USB-C Cutout (8×15)
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleHw373LidPort(false)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      !spec.lidHw373PortEnabled
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Solid Lid
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1.5">STL Encoding</div>
                <div className="inline-flex rounded-lg bg-[#111317] p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => onChangeStlFormat('binary')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      stlFormat === 'binary'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Binary STL
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeStlFormat('ascii')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      stlFormat === 'ascii'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    ASCII STL
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => onExportModel('body')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1c2029] px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Body .STL
              </button>
              <button
                type="button"
                onClick={() => onExportModel('lid')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1c2029] px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Lid .STL
              </button>
              <button
                type="button"
                onClick={() => onExportModel('print-bed')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1c2029] px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Print Bed .STL
              </button>
              <button
                type="button"
                onClick={() => onExportModel('full-stl')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/12 px-3 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-amber-400" />
                Full + Internals .STL
              </button>
              <button
                type="button"
                disabled={exportingGlb}
                onClick={() => onExportModel('full-glb')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                {exportingGlb ? 'Exporting GLB...' : 'Full + Internals .GLB'}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
