import React, { useEffect } from 'react';
import { Camera, Eye, Palette, Sparkles, X } from 'lucide-react';
import finalWhiteAssembledImg from '../assets/images/final_white_assembled_1797022735162.jpg';
import finalYellowBlackRealImg from '../assets/images/final_yellow_black_real_1797022736448.jpg';
import yellowLidBlackBodyImg from '../assets/images/yellow_lid_black_body_1796197431007.jpg';
import blackBoxYellowAccentsImg from '../assets/images/black_box_yellow_accents_1796197431814.jpg';
import hazardStripeIndustrialImg from '../assets/images/hazard_stripe_industrial_box_1796197433002.jpg';

interface PaintConceptsModalProps {
  open: boolean;
  onClose: () => void;
  onPreviewYellowBlack3D: () => void;
}

const SUBMISSION_PHOTOS = [
  {
    id: 'final-white',
    title: 'Final Assembled Box — White PLA',
    arabicTitle: 'الشكل النهائي وهو راكب بالكامل باللون الأبيض',
    badge: 'Submission Photo 1 · White',
    filename: 'iot_junction_box_final_white_assembled.jpg',
    image: finalWhiteAssembledImg,
    alt: 'Final assembled white 3D-printed PLA IoT junction box with OLED display, USB-C charging port, M12 glands, SCT-013, and ADXL345',
    caption:
      'Matches your real printed white body with closed lid, 4× M3 corner screws, lit 1.3" OLED, top-right HW-373 USB-C port, and rear M12 probes.',
  },
  {
    id: 'final-yellow-black',
    title: 'Final Assembled Box — Realistic Yellow & Black',
    arabicTitle: 'الشكل النهائي وهو متلون أصفر في أسود (واقعي للتسليم)',
    badge: 'Submission Photo 2 · Yellow × Black',
    filename: 'iot_junction_box_final_yellow_black.jpg',
    image: finalYellowBlackRealImg,
    alt: 'Final assembled IoT junction box realistically painted in matte black and safety yellow with OLED display, USB-C port, SCT-013, and ADXL345',
    caption:
      'Realistic hand-finished Duco yellow & matte black finish on the same lab bench with hazard-striped side mounting ear and black OLED bezel.',
  },
];

const CONCEPTS = [
  {
    id: 'yellow-lid',
    title: 'Option A: Industrial Two-Tone (Yellow Lid + Black Body)',
    arabicTitle: 'غطا أصفر بالكامل + جسم أسود مطفي (ستايل DeWalt / CAT)',
    badge: 'Cleanest Two-Tone',
    image: yellowLidBlackBodyImg,
    alt: 'IoT Junction Box with bright industrial yellow lid and matte black body',
    notes:
      'Keep the OLED bezel, 4 corner bolts, and USB-C rim black on a bright yellow lid; paint the lower body matte black with yellow M12 collars & mounting ears.',
    markerTip:
      'Use spray paint or 2–3 thin coats for the yellow lid so marker strokes do not streak over white PLA.',
  },
  {
    id: 'black-accents',
    title: 'Option B: Matte Black Base + Sharp Yellow Accents',
    arabicTitle: 'أسود مطفي + تحديدات صفراء على الشاشة والـ USB-C',
    badge: 'Best for Paint Markers',
    image: blackBoxYellowAccentsImg,
    alt: 'Matte black 3D printed IoT Junction Box with sharp yellow paint-marker accents',
    notes:
      'Color the main body & lid solid matte black, then highlight only raised/recessed features in yellow: OLED frame, USB-C border, mounting ears, and M12 gland nuts.',
    markerTip:
      'Easiest with Duco pens: black covers white PLA cleanly in 1–2 passes, and yellow pops cleanly on small crisp borders.',
  },
  {
    id: 'hazard-stripes',
    title: 'Option C: Heavy Equipment + Yellow/Black Hazard Stripes',
    arabicTitle: 'تصميم صناعي مع خطوط تحذير صفراء وأسود (Masking Tape)',
    badge: 'Pro Workshop Look',
    image: hazardStripeIndustrialImg,
    alt: 'Industrial black and yellow IoT gateway enclosure with diagonal hazard caution stripes',
    notes:
      'Matte black chassis with masked diagonal yellow caution stripes along one corner bevel, yellow OLED recess frame, and yellow tag around the USB-C charging port.',
    markerTip:
      'Lay 5 mm masking tape strips diagonally before drawing yellow over white PLA, then peel tape cleanly before ink fully cures.',
  },
];

export const PaintConceptsModal: React.FC<PaintConceptsModalProps> = ({
  open,
  onClose,
  onPreviewYellowBlack3D,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paint-concepts-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-xl border border-white/15 bg-[#161920] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/10 bg-[#161920]/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3 min-w-0">
            <Palette className="h-5 w-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 id="paint-concepts-title" className="text-lg font-semibold text-white">
                Final Project Photos &amp; Yellow × Black Paint Concepts
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Submission-ready realistic photos (White Assembled &amp; Yellow × Black) based on your printed 104×92×30 mm enclosure
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onPreviewYellowBlack3D();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview in 3D Viewer
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Project Photos"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-7">
          {/* Section 01: Final Submission Photos */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Camera className="h-4 w-4 text-emerald-400" />
                <span>Final Submission Photos (Assembled White &amp; Realistic Yellow × Black)</span>
              </div>
              <span className="text-xs text-emerald-300 font-medium" dir="rtl">
                صور جاهزة للتسليم من واقع البوكس المطبوع
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SUBMISSION_PHOTOS.map((photo) => (
                <article
                  key={photo.id}
                  className="rounded-xl border border-emerald-500/30 bg-[#1a1f27] overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#0e1116]">
                    <img
                      src={photo.image}
                      alt={photo.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-emerald-500 px-2.5 py-0.5 text-[11px] font-semibold text-slate-950 shadow">
                      {photo.badge}
                    </span>
                  </div>
                  <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-white">{photo.title}</h3>
                      <p className="text-xs text-emerald-300 font-medium" dir="rtl">
                        {photo.arabicTitle}
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed">{photo.caption}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Section 02: 3 Paint-Marker Style Concepts */}
          <section className="space-y-3 border-t border-white/10 pt-5">
            <h3 className="text-sm font-semibold text-slate-200">
              Additional Yellow × Black Color-Blocking Options (Duco Marker Guide)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {CONCEPTS.map((c) => (
                <article
                  key={c.id}
                  className="rounded-xl border border-white/10 bg-[#1c2029] overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#0e1116]">
                    <img
                      src={c.image}
                      alt={c.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-slate-950 shadow">
                      {c.badge}
                    </span>
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <h4 className="text-sm font-semibold text-white leading-snug">
                        {c.title}
                      </h4>
                      <p className="text-xs text-amber-300/90 font-medium" dir="rtl">
                        {c.arabicTitle}
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed">{c.notes}</p>
                    </div>
                    <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-[11px] text-amber-200/95 leading-snug">
                      <strong className="text-amber-400">Duco Tip:</strong> {c.markerTip}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Practical White PLA + Duco Marker Guide */}
          <section className="rounded-xl border border-white/10 bg-[#111318] p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Sparkles className="h-4 w-4 text-amber-400" />
                How to Avoid Marker Streaks on White 3D-Printed PLA
              </div>
              <ul className="space-y-1 text-slate-300 list-disc pl-4">
                <li>
                  <strong>Mask edges with tape:</strong> Layer lines wick wet Duco ink by capillary action; masking tape stops jagged bleeding along borders.
                </li>
                <li>
                  <strong>Light 400–600 grit scuff + wipe:</strong> Briefly smooth flat top surfaces and wipe off dust/oil with alcohol so paint bonds evenly.
                </li>
                <li>
                  <strong>Let white stay under yellow:</strong> If painting yellow accents/stripes, paint yellow onto the raw white PLA first, then fill black around it—yellow pops brighter over white than over black.
                </li>
                <li>
                  <strong>Finish with matte clear coat:</strong> Seal with 1–2 light mist coats of clear matte acrylic spray so marker paint never rubs off on your hands.
                </li>
              </ul>
            </div>

            <div className="space-y-1.5 text-right" dir="rtl">
              <div className="font-semibold text-amber-300">
                خلاصة سريعة للتلوين بقلم الدوكو على الطباعة البيضاء:
              </div>
              <ul className="space-y-1 text-slate-300 list-disc pr-4">
                <li>
                  لو لونت المساحات الكبيرة كلها بقلم دوكو أصفر مرة واحدة هيبان فيها خطوط القلم، فالأفضل تخلي <strong>الأغلب أسود</strong> (أو ترشه سبراي أسود مطفي) والأصفر يبقى تحديدات أو غطا بس.
                </li>
                <li>
                  استغل إن البوكس أصلاً <strong>أبيض</strong>: لو هتعمل خطوط تحذير صفراء أو برواز الشاشة، لون الأصفر على الأبيض الأول قبل ما تقفل حواليه بالأسود عشان يطلع فاقع ونضيف.
                </li>
                <li>
                  استخدم <strong>تيب ورق (Masking Tape)</strong> عند الحواف عشان خطوط الطباعة متشربش الحبر وتسيّح الشكل.
                </li>
                <li>
                  رشة <strong>ورنيش مطفي (Matte Clear)</strong> في الآخر بتدي ملمس مصنع وبتحمي اللون من التقشير.
                </li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
