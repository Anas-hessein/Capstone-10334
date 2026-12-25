import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Box,
  FileText,
  Home,
  Menu,
  Radio,
  RotateCcw,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { buildEnclosureParts } from './cad/enclosureBuilder';
import {
  analyzeEnclosureFitment,
  DEFAULT_ENCLOSURE_SPEC,
} from './cad/enclosureSpec';
import { FinishId } from './cad/materials';
import {
  CadViewport,
  CameraPreset,
  PartViewMode,
} from './components/CadViewport';
import { ControlDock } from './components/ControlDock';
import { BrochureModal } from './components/BrochureModal';
import { BusinessModelModal } from './components/BusinessModelModal';
import { CircuitDiagramModal } from './components/CircuitDiagramModal';
import { PaintConceptsModal } from './components/PaintConceptsModal';
import { PdfViewerModal } from './components/PdfViewerModal';
import { DocumentsView } from './components/showcase/DocumentsView';
import { HomeView } from './components/showcase/HomeView';
import { ModelTestingView } from './components/showcase/ModelTestingView';
import { PicoControlView } from './components/showcase/PicoControlView';
import { PrototypeView } from './components/showcase/PrototypeView';
import { TeamView } from './components/showcase/TeamView';
import { ProjectPdfDocument, ShowcaseTabId } from './data/mpdsShowcaseData';
import { loadSavedPicoIp, PicoCaptureResult } from './utils/picoClient';

interface SidebarNavItem {
  id: ShowcaseTabId;
  label: string;
  section: 'pages' | 'project';
  icon: typeof Home;
}

const SIDEBAR_ITEMS: SidebarNavItem[] = [
  { id: 'overview', label: 'Home', section: 'pages', icon: Home },
  { id: 'prototype', label: '1 · The Prototype', section: 'pages', icon: Wrench },
  { id: 'models', label: '2 · Model & Testing', section: 'pages', icon: Activity },
  { id: 'team', label: '3 · The Team', section: 'pages', icon: Users },
  { id: 'pico', label: '4 · Pico W Control', section: 'pages', icon: Radio },
  { id: 'cad', label: '3D CAD Viewer', section: 'project', icon: Box },
  { id: 'documents', label: 'Documents', section: 'project', icon: FileText },
];

function readInitialTab(): ShowcaseTabId {
  if (typeof window === 'undefined') return 'overview';
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (
    hash === 'overview' ||
    hash === 'prototype' ||
    hash === 'models' ||
    hash === 'team' ||
    hash === 'pico' ||
    hash === 'cad' ||
    hash === 'documents'
  ) {
    return hash;
  }
  return 'overview';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ShowcaseTabId>(readInitialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [picoIp, setPicoIp] = useState<string>(loadSavedPicoIp);
  const [lastCapture, setLastCapture] = useState<PicoCaptureResult | null>(null);

  const spec = DEFAULT_ENCLOSURE_SPEC;
  const [viewMode, setViewMode] = useState<PartViewMode>('assembly');
  const [explodedFactor, setExplodedFactor] = useState<number>(0);
  const [showHardware, setShowHardware] = useState<boolean>(true);
  const [showWireframe, setShowWireframe] = useState<boolean>(false);
  const [finishId, setFinishId] = useState<FinishId>('yellow-black');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [circuitOpen, setCircuitOpen] = useState<boolean>(false);
  const [paintConceptsOpen, setPaintConceptsOpen] = useState<boolean>(false);
  const [brochureOpen, setBrochureOpen] = useState<boolean>(false);
  const [businessModelOpen, setBusinessModelOpen] = useState<boolean>(false);
  const [selectedPdf, setSelectedPdf] = useState<ProjectPdfDocument | null>(null);
  const [cameraPresetRequest, setCameraPresetRequest] = useState<{
    preset: CameraPreset;
    seq: number;
  } | null>(null);

  const navigateToTab = useCallback((tab: ShowcaseTabId) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.location.hash = tab === 'overview' ? '' : tab;
      if (tab !== 'cad') {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => setActiveTab(readInitialTab());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const builtParts = useMemo(() => buildEnclosureParts(spec), [spec]);
  const fitment = useMemo(() => analyzeEnclosureFitment(spec), [spec]);

  useEffect(() => {
    return () => {
      builtParts.bodyGeometry.dispose();
      builtParts.lidGeometry.dispose();
      builtParts.bodySubGeometries.forEach((g) => g.dispose());
      builtParts.lidSubGeometries.forEach((g) => g.dispose());
    };
  }, [builtParts]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          return;
        }
        if (selectedPdf) {
          setSelectedPdf(null);
          return;
        }
        if (businessModelOpen) {
          setBusinessModelOpen(false);
          return;
        }
        if (brochureOpen) {
          setBrochureOpen(false);
          return;
        }
        if (paintConceptsOpen) {
          setPaintConceptsOpen(false);
          return;
        }
        if (circuitOpen) {
          setCircuitOpen(false);
          return;
        }
      }
      if (
        activeTab !== 'cad' ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'e' || e.key === 'E') {
        setViewMode('assembly');
        setExplodedFactor((prev) => (prev > 0.1 ? 0 : 0.75));
      } else if (e.key === '1') {
        setViewMode('assembly');
      } else if (e.key === '2') {
        setViewMode('body');
      } else if (e.key === '3') {
        setViewMode('lid');
      } else if (e.key === '4') {
        setViewMode('print-bed');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    mobileMenuOpen,
    circuitOpen,
    paintConceptsOpen,
    brochureOpen,
    businessModelOpen,
    selectedPdf,
  ]);

  const handleSelectCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPresetRequest((prev) => ({ preset, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const pageItems = SIDEBAR_ITEMS.filter((i) => i.section === 'pages');
  const projectItems = SIDEBAR_ITEMS.filter((i) => i.section === 'project');

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full bg-[#11161d] border-r border-[#262e3a]">
      {/* Brand */}
      <button
        type="button"
        onClick={() => navigateToTab('overview')}
        className="text-left px-5 py-5 border-b border-[#262e3a] hover:bg-white/[0.02] transition-colors shrink-0"
      >
        <p className="font-mono-tabular text-[10px] font-semibold tracking-[0.16em] text-[#f5a623] uppercase">
          TEAM 10334 · CAPSTONE
        </p>
        <p className="text-[15px] font-bold tracking-tight text-[#e6edf3] mt-0.5 leading-tight">
          Motor Fault Diagnosis
        </p>
        <p className="text-[11px] font-mono-tabular text-[#8b949e] mt-1">
          M.P.D.S · STEM Egypt
        </p>
      </button>

      {/* Navigation Links */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto py-4 space-y-6">
        <div className="space-y-0.5">
          <p className="px-5 pb-1.5 text-[10px] font-mono-tabular font-semibold tracking-[0.16em] text-[#6e7681] uppercase">
            Pages
          </p>
          {pageItems.map((item, idx) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium transition-colors text-left border-l-[3px] ${
                  active
                    ? 'bg-[#1a222d] text-white border-[#f5a623]'
                    : 'text-[#8b949e] hover:bg-white/[0.03] hover:text-[#e6edf3] border-transparent'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#f5a623]' : 'text-[#6e7681]'
                  }`}
                />
                <span className="truncate flex-1">{item.label}</span>
                <span className="font-mono-tabular text-[10px] text-[#6e7681]">
                  0{idx}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-0.5 border-t border-[#262e3a] pt-4">
          <p className="px-5 pb-1.5 text-[10px] font-mono-tabular font-semibold tracking-[0.16em] text-[#6e7681] uppercase">
            Enclosure &amp; Files
          </p>
          {projectItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium transition-colors text-left border-l-[3px] ${
                  active
                    ? 'bg-[#1a222d] text-white border-[#f5a623]'
                    : 'text-[#8b949e] hover:bg-white/[0.03] hover:text-[#e6edf3] border-transparent'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#f5a623]' : 'text-[#6e7681]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom Pico Reference & Info */}
      <div className="px-4 py-4 border-t border-[#262e3a] space-y-2.5 shrink-0 text-[11px]">
        <button
          type="button"
          onClick={() => navigateToTab('pico')}
          className="w-full rounded-[4px] border border-[#262e3a] border-l-[3px] border-l-[#4cc38a] bg-[#0e1117] px-3 py-2 text-left hover:border-[#344052] transition-colors"
        >
          <p className="font-mono-tabular text-[9px] tracking-[0.14em] text-[#8b949e] uppercase">
            Saved Pico W IP
          </p>
          <p className="font-mono-tabular text-xs text-[#4cc38a] font-semibold mt-0.5 truncate">
            {picoIp}
          </p>
        </button>
        <p className="font-mono-tabular text-[10px] text-[#6e7681] leading-snug px-0.5">
          Hawamdiya Sugar Pilot · View-Only
        </p>
      </div>
    </div>
  );

  return (
    <div
      className={
        activeTab === 'cad'
          ? 'flex h-screen overflow-hidden bg-[#0e1117] text-[#e6edf3]'
          : 'flex min-h-screen ind-bg-grid text-[#e6edf3]'
      }
    >
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-20">
        {renderSidebarNav()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-3 right-3 h-8 w-8 rounded-[4px] border border-[#262e3a] bg-[#161b22] text-[#e6edf3] flex items-center justify-center z-20"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={
          activeTab === 'cad'
            ? 'flex-1 flex flex-col min-w-0 h-screen overflow-hidden'
            : 'flex-1 flex flex-col min-w-0 min-h-screen'
        }
      >
        {/* Mobile Top Bar */}
        <header className="flex lg:hidden items-center justify-between gap-3 px-4 h-14 bg-[#11161d] border-b border-[#262e3a] sticky top-0 z-30 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex items-center gap-2 rounded-[4px] border border-[#262e3a] bg-[#161b22] px-2.5 py-1.5 text-xs font-medium text-[#e6edf3]"
          >
            <Menu className="h-4 w-4" />
            Menu
          </button>
          <span className="font-mono-tabular text-xs font-semibold tracking-wider text-white uppercase">
            M.P.D.S · Team 10334
          </span>
          <button
            type="button"
            onClick={() => navigateToTab('pico')}
            aria-label="Open Pico W Control"
            className="h-8 w-8 rounded-[4px] border border-[#262e3a] bg-[#161b22] flex items-center justify-center text-[#4cc38a]"
          >
            <Radio className="h-4 w-4" />
          </button>
        </header>

        {/* Active Page Content */}
        <main
          className={
            activeTab === 'cad' ? 'relative flex-1 min-h-0 overflow-hidden' : 'flex-1'
          }
        >
          {activeTab === 'overview' && (
            <HomeView
              onNavigate={navigateToTab}
              onOpenBrochure={() => setBrochureOpen(true)}
              onOpenBusinessModel={() => setBusinessModelOpen(true)}
            />
          )}

          {activeTab === 'prototype' && (
            <PrototypeView
              onNavigate={navigateToTab}
              onOpenCircuit={() => setCircuitOpen(true)}
            />
          )}

          {activeTab === 'models' && (
            <ModelTestingView
              lastCapture={lastCapture}
              picoIp={picoIp}
              onNavigate={navigateToTab}
            />
          )}

          {activeTab === 'team' && (
            <TeamView onOpenPdf={(doc) => setSelectedPdf(doc)} />
          )}

          {activeTab === 'pico' && (
            <PicoControlView
              picoIp={picoIp}
              onChangePicoIp={setPicoIp}
              lastCapture={lastCapture}
              onCaptureComplete={(res) => setLastCapture(res)}
              onNavigate={navigateToTab}
            />
          )}

          {activeTab === 'documents' && (
            <DocumentsView
              onOpenBrochure={() => setBrochureOpen(true)}
              onOpenBusinessModel={() => setBusinessModelOpen(true)}
              onOpenCircuit={() => setCircuitOpen(true)}
              onOpenPhotos={() => setPaintConceptsOpen(true)}
              onOpenPdf={(doc) => setSelectedPdf(doc)}
            />
          )}

          {activeTab === 'cad' && (
            <div className="relative w-full h-full">
              <CadViewport
                spec={spec}
                builtParts={builtParts}
                viewMode={viewMode}
                explodedFactor={explodedFactor}
                showHardware={showHardware}
                showWireframe={showWireframe}
                finishId={finishId}
                cameraPresetRequest={cameraPresetRequest}
              />

              {/* Top Overlay Info & View-Only Actions inside 3D CAD Tab */}
              <div className="absolute top-3 left-5 right-5 z-10 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
                <div className="hidden xl:flex items-center gap-2 text-xs text-[#c9d1d9] font-mono-tabular bg-[#11161d]/85 backdrop-blur-sm border border-[#262e3a] rounded-[4px] px-3 py-1.5">
                  <span>
                    {spec.outerWidth}.0 × {spec.outerDepth}.0 ×{' '}
                    {fitment.totalOuterHeightMm.toFixed(1)} mm ({spec.wallThickness} mm
                    wall · {spec.infillPercent}% infill)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>ADXL345 + SCT-013 (Back -Z)</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => setCircuitOpen(true)}
                    className="rounded-[4px] border border-[#262e3a] bg-[#161b22]/95 px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:border-[#f5a623] transition-colors whitespace-nowrap"
                  >
                    Circuit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaintConceptsOpen(true)}
                    className="rounded-[4px] border border-[#262e3a] bg-[#161b22]/95 px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:border-[#f5a623] transition-colors whitespace-nowrap"
                  >
                    Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('assembly');
                      setExplodedFactor(0);
                      setShowHardware(true);
                      handleSelectCameraPreset('isometric');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#161920]/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset View
                  </button>
                </div>
              </div>

              <ControlDock
                collapsed={dockCollapsed}
                onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                explodedFactor={explodedFactor}
                onChangeExplodedFactor={setExplodedFactor}
                showHardware={showHardware}
                onToggleHardware={() => setShowHardware((prev) => !prev)}
                showWireframe={showWireframe}
                onToggleWireframe={() => setShowWireframe((prev) => !prev)}
                finishId={finishId}
                onChangeFinish={setFinishId}
                onSelectCameraPreset={handleSelectCameraPreset}
              />
            </div>
          )}
        </main>

        {/* Quiet Footer on Scrolling Pages */}
        {activeTab !== 'cad' && (
          <footer className="border-t border-[#262e3a] bg-[#11161d] mt-8">
            <div className="mx-auto max-w-[1120px] px-5 md:px-9 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#8b949e]">
              <p>
                <span className="text-[#e6edf3] font-medium">Team 10334</span> · Motor Fault Diagnosis (M.P.D.S)
              </p>
              <a
                href="mailto:anaskilled40@gmail.com"
                className="font-mono-tabular text-[#f5a623] hover:text-[#fbbf4c] transition-colors whitespace-nowrap"
              >
                anaskilled40@gmail.com
              </a>
            </div>
          </footer>
        )}
      </div>

      {/* Read-Only Modals */}
      <CircuitDiagramModal
        open={circuitOpen}
        onClose={() => setCircuitOpen(false)}
      />

      <PaintConceptsModal
        open={paintConceptsOpen}
        onClose={() => setPaintConceptsOpen(false)}
        onPreviewYellowBlack3D={() => {
          navigateToTab('cad');
          setFinishId('yellow-black');
          setViewMode('assembly');
          handleSelectCameraPreset('isometric');
        }}
      />

      <BrochureModal
        open={brochureOpen}
        onClose={() => setBrochureOpen(false)}
      />

      <BusinessModelModal
        open={businessModelOpen}
        onClose={() => setBusinessModelOpen(false)}
      />

      <PdfViewerModal
        doc={selectedPdf}
        onClose={() => setSelectedPdf(null)}
      />
    </div>
  );
}
