import React from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Cpu,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  Presentation,
  ScrollText,
} from 'lucide-react';
import {
  PROJECT_PDF_DOCUMENTS,
  ProjectPdfDocument,
} from '../../data/mpdsShowcaseData';

interface DocumentsViewProps {
  onOpenBrochure: () => void;
  onOpenBusinessModel: () => void;
  onOpenCircuit: () => void;
  onOpenPhotos: () => void;
  onOpenPdf: (doc: ProjectPdfDocument) => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  onOpenBrochure,
  onOpenBusinessModel,
  onOpenCircuit,
  onOpenPhotos,
  onOpenPdf,
}) => {
  const exhibitionDocs = PROJECT_PDF_DOCUMENTS.filter(
    (doc) => doc.group === 'exhibition'
  );
  const logbookDocs = PROJECT_PDF_DOCUMENTS.filter(
    (doc) => doc.group === 'logbook'
  );

  const interactiveViews = [
    {
      id: 'brochure',
      title: 'Project Brochure',
      meta: 'Tri-fold A4 · Interactive View',
      description:
        'Team 10334 overview covering the problem, hardware pipeline, validation timeline, and key prototype metrics.',
      actionLabel: 'View Brochure',
      icon: FileText,
      onClick: onOpenBrochure,
    },
    {
      id: 'bmc',
      title: 'Business Model Canvas',
      meta: '16:9 Widescreen · Interactive View',
      description:
        'All nine commercial blocks anchored on the Hawamdiya Sugar Refining Plant pilot and 1,979 EGP local BOM.',
      actionLabel: 'View Canvas',
      icon: LayoutGrid,
      onClick: onOpenBusinessModel,
    },
    {
      id: 'circuit',
      title: 'Circuit Diagram',
      meta: '7 Subsystems · Interactive Schematic',
      description:
        'Wiring architecture for Pico W, SCT-013 3.5 mm AUX bias circuit, ADXL345, HW-373, 18650, and 1.3" OLED.',
      actionLabel: 'View Schematic',
      icon: Cpu,
      onClick: onOpenCircuit,
    },
    {
      id: 'photos',
      title: 'Project Photos',
      meta: 'High-Resolution Gallery',
      description:
        'Side-by-side white assembly and yellow-and-black industrial paint studies for the 3D-printed enclosure.',
      actionLabel: 'View Photos',
      icon: ImageIcon,
      onClick: onOpenPhotos,
    },
  ];

  const renderPdfIcon = (id: string) => {
    if (id === 'poster') return Presentation;
    if (id === 'handout') return ScrollText;
    return BookOpen;
  };

  return (
    <div className="mx-auto max-w-[1120px] px-5 md:px-9 py-8 md:py-10 space-y-10">
      <header className="ind-hero space-y-2">
        <p className="ind-kicker">READ-ONLY ARCHIVE / TEAM 10334</p>
        <h1 className="text-3xl md:text-[34px] font-bold tracking-tight text-white leading-tight">
          Deliverables &amp; Documents
        </h1>
        <p className="text-sm text-[#8b949e] max-w-2xl leading-relaxed">
          Browse the portfolio, exhibition poster, handout, all three engineering
          logbooks, brochure, business model canvas, and circuit diagram in one tap.
        </p>
      </header>

      {/* Portfolio, Poster & Handout */}
      <section className="space-y-5">
        <h2 className="text-xl font-semibold text-white">
          Portfolio, Poster &amp; Handout
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {exhibitionDocs.map((doc) => {
            const Icon = renderPdfIcon(doc.id);
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => onOpenPdf(doc)}
                className="group text-left rounded-[4px] border border-[#262e3a] border-t-[3px] border-t-[#f5a623] bg-[#161b22] p-5 hover:bg-[#1c222b] transition-colors flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-9 w-9 rounded-lg bg-amber-500/12 text-amber-400 flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-amber-400 transition-colors shrink-0" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-white">
                      {doc.title}
                    </h3>
                    <p className="text-xs font-mono-tabular text-slate-400">
                      {doc.meta}
                    </p>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {doc.description}
                  </p>
                </div>

                <span className="text-xs font-medium text-amber-400 group-hover:text-amber-300 transition-colors">
                  View {doc.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Team 10334 Engineering Logbooks */}
      <section className="space-y-5">
        <h2 className="text-xl font-semibold text-white">
          Engineering Logbooks (Weeks 1–14)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {logbookDocs.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => onOpenPdf(doc)}
              className="group text-left rounded-[4px] border border-[#262e3a] border-t-[3px] border-t-[#f5a623] bg-[#161b22] p-5 hover:bg-[#1c222b] transition-colors flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-9 w-9 rounded-lg bg-amber-500/12 text-amber-400 flex items-center justify-center shrink-0">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-amber-400 transition-colors shrink-0" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-white">
                    {doc.title}
                  </h3>
                  <p className="text-xs font-mono-tabular text-slate-400">
                    {doc.meta}
                  </p>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  {doc.description}
                </p>
              </div>

              <span className="text-xs font-medium text-amber-400 group-hover:text-amber-300 transition-colors">
                View Logbook
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Interactive Read-Only Views */}
      <section className="space-y-5">
        <h2 className="text-xl font-semibold text-white">
          Interactive Project Views
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {interactiveViews.map((doc) => {
            const Icon = doc.icon;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={doc.onClick}
                className="group ind-card text-left hover:bg-[#1c222b] transition-colors flex flex-col justify-between gap-5"
                style={{ borderTopColor: '#5ea8ff' }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-8 w-8 rounded-[3px] bg-[#5ea8ff]/15 text-[#5ea8ff] flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#8b949e] group-hover:text-[#f5a623] transition-colors shrink-0" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-white">
                      {doc.title}
                    </h3>
                    <p className="text-xs font-mono-tabular text-[#8b949e]">
                      {doc.meta}
                    </p>
                  </div>

                  <p className="text-xs text-[#8b949e] leading-relaxed">
                    {doc.description}
                  </p>
                </div>

                <span className="text-xs font-mono-tabular font-semibold text-[#5ea8ff] group-hover:text-[#f5a623] transition-colors">
                  {doc.actionLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
