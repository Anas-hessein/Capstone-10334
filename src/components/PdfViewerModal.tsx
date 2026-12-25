import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ProjectPdfDocument } from '../data/mpdsShowcaseData';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfViewerModalProps {
  doc: ProjectPdfDocument | null;
  onClose: () => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({ doc, onClose }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [zoom, setZoom] = useState<number>(1);
  const [fitSize, setFitSize] = useState<{ w: number; h: number }>({ w: 960, h: 700 });
  const [loadingDoc, setLoadingDoc] = useState<boolean>(false);
  const [renderingPage, setRenderingPage] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imageNaturalSize, setImageNaturalSize] = useState<{ w: number; h: number } | null>(null);

  // Measure viewport box for automatic crisp fitting
  useEffect(() => {
    if (!doc) return;
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const w = Math.max(240, el.clientWidth - 32);
      const h = Math.max(240, el.clientHeight - 32);
      setFitSize({ w, h });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [doc]);

  // Load PDF document via PDF.js (never triggers browser download)
  useEffect(() => {
    if (!doc) {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      if (pdfDocRef.current) {
        pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
      return;
    }

    let cancelled = false;
    setLoadingDoc(true);
    setErrorMsg(null);
    setNumPages(doc.pageCount);
    setPageNumber(1);
    setPageInput('1');
    setZoom(1);
    setImageNaturalSize(null);

    if (doc.previewImagePath) {
      setLoadingDoc(false);
      setRenderingPage(false);
      return;
    }

    const loadingTask = pdfjsLib.getDocument({ url: doc.filePath });

    loadingTask.promise
      .then((loadedPdf) => {
        if (cancelled) {
          loadedPdf.cleanup();
          return;
        }
        pdfDocRef.current = loadedPdf;
        setNumPages(loadedPdf.numPages);
        setLoadingDoc(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('PDF load failed:', err);
        setErrorMsg('Unable to render this document preview right now.');
        setLoadingDoc(false);
      });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      loadingTask.destroy().catch(() => {});
      if (pdfDocRef.current) {
        pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
    };
  }, [doc]);

  // Render active page onto high-DPI canvas (PDF.js docs only)
  useEffect(() => {
    if (!doc || doc.previewImagePath || loadingDoc || errorMsg) return;
    const pdfDoc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas) return;

    let cancelled = false;
    setRenderingPage(true);

    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    pdfDoc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const scaleW = fitSize.w / baseViewport.width;
        const scaleH = fitSize.h / baseViewport.height;
        const fitScale = Math.min(scaleW, scaleH);
        const cssScale = Math.max(0.25, fitScale * zoom);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: cssScale * dpr });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(baseViewport.width * cssScale)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * cssScale)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const task = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        });
        renderTaskRef.current = task;

        return task.promise;
      })
      .then(() => {
        if (!cancelled) {
          setRenderingPage(false);
        }
      })
      .catch((err) => {
        if (err?.name === 'RenderingCancelledException') return;
        if (!cancelled) {
          console.error('PDF page render error:', err);
          setRenderingPage(false);
        }
      });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
    };
  }, [doc, loadingDoc, errorMsg, pageNumber, fitSize, zoom]);

  const goToPage = useCallback(
    (next: number) => {
      const clamped = Math.max(1, Math.min(numPages || 1, next));
      setPageNumber(clamped);
      setPageInput(String(clamped));
      if (containerRef.current) {
        containerRef.current.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [numPages]
  );

  // Keyboard navigation
  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        if (numPages > 1) goToPage(pageNumber + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        if (numPages > 1) goToPage(pageNumber - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, onClose, numPages, pageNumber, goToPage]);

  if (!doc) return null;

  const commitPageInput = () => {
    const parsed = parseInt(pageInput, 10);
    if (Number.isFinite(parsed)) {
      goToPage(parsed);
    } else {
      setPageInput(String(pageNumber));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2 md:p-5 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex flex-col w-full max-w-6xl h-[93vh] overflow-hidden rounded-xl border border-white/15 bg-[#161920] text-slate-100 shadow-2xl">
        {/* Header — Strictly View Only (Zero Download / Print / Export Controls) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#161920] px-4 md:px-5 py-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="pdf-viewer-title"
                className="text-sm md:text-base font-semibold text-white truncate"
              >
                {doc.title}
              </h2>
              <p className="text-[11px] font-mono-tabular text-slate-400 truncate">
                {doc.category} · {numPages || doc.pageCount}{' '}
                {(numPages || doc.pageCount) === 1 ? 'page' : 'pages'} · View only
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Page Navigation (multi-page docs only) */}
            {numPages > 1 && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#101217] px-1 py-1">
                <button
                  type="button"
                  onClick={() => goToPage(pageNumber - 1)}
                  disabled={pageNumber <= 1}
                  aria-label="Previous page"
                  className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1 px-1 text-xs font-mono-tabular text-slate-300">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Current page number"
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                    onBlur={commitPageInput}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitPageInput();
                    }}
                    className="w-9 rounded bg-[#1a1f28] border border-white/12 px-1.5 py-0.5 text-center text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-slate-500">/</span>
                  <span>{numPages}</span>
                </div>
                <button
                  type="button"
                  onClick={() => goToPage(pageNumber + 1)}
                  disabled={pageNumber >= numPages}
                  aria-label="Next page"
                  className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35 transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Zoom Controls */}
            <div className="hidden sm:inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#101217] px-1 py-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                aria-label="Zoom out"
                className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-11 text-center text-xs font-mono-tabular text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                aria-label="Zoom in"
                className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Fit page"
                aria-label="Fit page"
                className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${doc.title}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Canvas Stage */}
        <div
          ref={containerRef}
          onContextMenu={(e) => e.preventDefault()}
          className="relative flex-1 min-h-0 overflow-auto bg-[#0e1116] flex items-start justify-center p-4"
        >
          {loadingDoc && (
            <div className="my-auto flex flex-col items-center gap-3 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
              <p className="text-xs">Loading document preview...</p>
            </div>
          )}

          {errorMsg && !loadingDoc && (
            <div className="my-auto text-center space-y-2 max-w-md">
              <p className="text-sm font-medium text-white">{errorMsg}</p>
              <p className="text-xs text-slate-400">
                Try closing and reopening the document card.
              </p>
            </div>
          )}

          {!loadingDoc && !errorMsg && doc.previewImagePath && (
            <div className="relative my-auto shadow-2xl rounded-sm overflow-hidden bg-white">
              <img
                src={doc.previewImagePath}
                alt={doc.title}
                draggable={false}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth && img.naturalHeight) {
                    setImageNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                  }
                }}
                onError={() => {
                  setErrorMsg('Unable to render this document preview right now.');
                }}
                style={
                  imageNaturalSize
                    ? (() => {
                        const fitScale = Math.min(
                          fitSize.w / imageNaturalSize.w,
                          fitSize.h / imageNaturalSize.h
                        );
                        const cssScale = Math.max(0.1, fitScale * zoom);
                        return {
                          width: `${Math.floor(imageNaturalSize.w * cssScale)}px`,
                          height: `${Math.floor(imageNaturalSize.h * cssScale)}px`,
                        };
                      })()
                    : { maxWidth: `${fitSize.w}px`, maxHeight: `${fitSize.h}px` }
                }
                className="block select-none"
              />
            </div>
          )}

          {!loadingDoc && !errorMsg && !doc.previewImagePath && (
            <div className="relative my-auto shadow-2xl rounded-sm overflow-hidden bg-white">
              <canvas ref={canvasRef} className="block" />
              {renderingPage && (
                <div className="absolute top-2 right-2 rounded-md bg-slate-900/75 px-2 py-1 text-[11px] text-amber-300 flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Rendering...
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
