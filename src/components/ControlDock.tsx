import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cpu,
  Grid,
  Layers,
} from 'lucide-react';
import { FINISH_PRESETS, FinishId } from '../cad/materials';
import { CameraPreset, PartViewMode } from './CadViewport';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  viewMode: PartViewMode;
  onChangeViewMode: (mode: PartViewMode) => void;
  explodedFactor: number;
  onChangeExplodedFactor: (val: number) => void;
  showHardware: boolean;
  onToggleHardware: () => void;
  showWireframe: boolean;
  onToggleWireframe: () => void;
  finishId: FinishId;
  onChangeFinish: (id: FinishId) => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
}

const VIEW_MODES: { id: PartViewMode; label: string }[] = [
  { id: 'assembly', label: 'Assembly' },
  { id: 'body', label: 'Body' },
  { id: 'lid', label: 'Lid' },
  { id: 'print-bed', label: 'Print Bed' },
];

const CAMERA_BUTTONS: { id: CameraPreset; label: string }[] = [
  { id: 'isometric', label: 'Iso' },
  { id: 'top', label: 'Top' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'underside', label: 'Under' },
];

export const ControlDock: React.FC<ControlDockProps> = ({
  collapsed,
  onToggleCollapse,
  viewMode,
  onChangeViewMode,
  explodedFactor,
  onChangeExplodedFactor,
  showHardware,
  onToggleHardware,
  showWireframe,
  onToggleWireframe,
  finishId,
  onChangeFinish,
  onSelectCameraPreset,
}) => {
  return (
    <div
      className={`fixed bottom-4 left-1/2 z-20 -translate-x-1/2 w-[min(920px,96vw)] transition-transform duration-200 ease-out ${
        collapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Handle */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          className="inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[#161920]/95 px-3.5 py-1 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap"
        >
          {collapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Show Controls
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Hide Controls
            </>
          )}
        </button>
      </div>

      {/* Main Dock Body — View-Only Controls */}
      <div className="rounded-xl border border-white/12 bg-[#161920]/95 p-3 shadow-2xl space-y-2.5">
        {/* Top Control Row: Part View, Exploded Slider, Inspection Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-[#101217] p-1 border border-white/8"
            role="group"
            aria-label="Part view mode"
          >
            {VIEW_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeViewMode(m.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === m.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-white/6'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 px-2 min-w-[190px] flex-1 max-w-[260px]">
            <label
              htmlFor="exploded-slider"
              className="text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Layers className="h-3.5 w-3.5 text-amber-400" />
              Explode
            </label>
            <input
              id="exploded-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(explodedFactor * 100)}
              disabled={viewMode !== 'assembly'}
              onChange={(e) => onChangeExplodedFactor(Number(e.target.value) / 100)}
              className="cad-slider w-full disabled:opacity-40"
              aria-label="Exploded view separation"
            />
            <span className="text-xs text-slate-400 font-mono-tabular w-9 text-right shrink-0">
              {Math.round(explodedFactor * 100)}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleHardware}
              aria-pressed={showHardware}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showHardware
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-white/10 bg-[#101217] text-slate-300 hover:text-white'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              Internals
            </button>
            <button
              type="button"
              onClick={onToggleWireframe}
              aria-pressed={showWireframe}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showWireframe
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-white/10 bg-[#101217] text-slate-300 hover:text-white'
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              CAD Edges
            </button>
          </div>
        </div>

        {/* Bottom Control Row: Camera Presets & Material Swatches */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-2.5">
          <div className="flex items-center gap-1" role="group" aria-label="Camera presets">
            {CAMERA_BUTTONS.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => onSelectCameraPreset(cam.id)}
                className="px-2.5 py-1.5 rounded-md border border-white/8 bg-[#101217] text-xs font-medium text-slate-300 hover:text-white hover:border-white/20 transition-colors whitespace-nowrap shrink-0"
              >
                {cam.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label="Enclosure finish">
            {FINISH_PRESETS.map((preset) => {
              const bodyHex = `#${preset.color.toString(16).padStart(6, '0')}`;
              const lidHex = preset.lidColor
                ? `#${preset.lidColor.toString(16).padStart(6, '0')}`
                : bodyHex;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeFinish(preset.id)}
                  title={preset.label}
                  aria-label={preset.label}
                  aria-pressed={finishId === preset.id}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                    finishId === preset.id
                      ? 'border-amber-500 text-white bg-white/8'
                      : 'border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-sm border border-white/25 shrink-0"
                    style={{
                      background: preset.lidColor
                        ? `linear-gradient(135deg, ${lidHex} 50%, ${bodyHex} 50%)`
                        : bodyHex,
                    }}
                  />
                  <span className="hidden md:inline">{preset.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
