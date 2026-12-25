import React from 'react';
import { BookOpen, Mail, MapPin } from 'lucide-react';
import anasPhotoImg from '../../assets/images/anas_hessen_id_photo.jpg';
import hamdyPhotoImg from '../../assets/images/mohamed_hamdy_photo.jpg';
import moeLogoImg from '../../assets/images/moe_egypt_logo.png';
import salemPhotoImg from '../../assets/images/salem_ahmed_photo.jpg';
import stemLogoImg from '../../assets/images/stem_egypt_logo.png';
import {
  PROJECT_PDF_DOCUMENTS,
  ProjectPdfDocument,
  TEAM_MEMBERS,
  TeamMemberProfile,
} from '../../data/mpdsShowcaseData';

interface TeamViewProps {
  onOpenPdf: (doc: ProjectPdfDocument) => void;
}

const PHOTOS: Record<TeamMemberProfile['key'], string> = {
  salem: salemPhotoImg,
  hamdy: hamdyPhotoImg,
  anas: anasPhotoImg,
};

export const TeamView: React.FC<TeamViewProps> = ({ onOpenPdf }) => {
  return (
    <div className="mx-auto max-w-[1120px] px-5 md:px-9 py-8 md:py-10 space-y-10">
      <header className="ind-hero space-y-2">
        <p className="ind-kicker">PAGE 03 / TEAM 10334 · STEM EGYPT</p>
        <h1 className="text-3xl md:text-[34px] font-bold tracking-tight text-white leading-tight">
          The Team
        </h1>
        <p className="text-sm text-[#8b949e] max-w-2xl leading-relaxed">
          Built by three STEM Egypt students combining embedded electronics,
          custom 3D-printed enclosure CAD, and machine-learning motor fault
          diagnosis.
        </p>
      </header>

      {/* 3-Column Team Grid (All Real Member Photos) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {TEAM_MEMBERS.map((member, idx) => {
          const logbook = PROJECT_PDF_DOCUMENTS.find(
            (doc) => doc.id === member.logbookId
          );
          const accents = ['#f5a623', '#5ea8ff', '#4cc38a'];
          const accent = accents[idx % accents.length];
          return (
            <article
              key={member.key}
              className="ind-card p-0 overflow-hidden flex flex-col"
              style={{ borderTopColor: accent }}
            >
              <div className="aspect-square bg-[#0e1117] overflow-hidden">
                <img
                  src={PHOTOS[member.key]}
                  alt={`${member.fullName} — Team 10334`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top block"
                />
              </div>
              <div className="p-5 flex flex-col justify-between gap-4 border-t border-white/8 flex-1">
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-base font-semibold text-white">
                      {member.fullName}
                    </h2>
                    <span className="text-xs font-mono-tabular text-amber-400 shrink-0">
                      {member.studentId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Capstone Engineer · Team 10334
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed pt-1">
                    {member.focusArea}
                  </p>
                </div>

                {logbook && (
                  <button
                    type="button"
                    onClick={() => onOpenPdf(logbook)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors w-fit"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>View Logbook ({logbook.pageCount} pages)</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Institutional & Contact Strip */}
      <section className="ind-panel p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="h-14 w-14 rounded-lg bg-white p-1.5 flex items-center justify-center shrink-0">
            <img
              src={stemLogoImg}
              alt="STEM Egypt"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain block"
            />
          </div>
          <div className="h-14 w-14 rounded-lg bg-white p-1.5 flex items-center justify-center shrink-0">
            <img
              src={moeLogoImg}
              alt="Ministry of Education Egypt"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain block"
            />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-white">
              STEM Egypt · Team 10334
            </p>
            <p className="text-xs text-slate-400">
              Motor Predictive Diagnosis System (M.P.D.S)
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 text-xs text-slate-300">
          <a
            href="mailto:anaskilled40@gmail.com"
            className="inline-flex items-center gap-2 hover:text-amber-400 transition-colors"
          >
            <Mail className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>anaskilled40@gmail.com</span>
          </a>
          <div className="inline-flex items-center gap-2 text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>Hawamdiya Sugar Refining Plant, Giza</span>
          </div>
        </div>
      </section>
    </div>
  );
};
