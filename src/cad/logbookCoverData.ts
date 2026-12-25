/**
 * Grounded content specification and text wrapping helpers for the
 * Team 10334 — M.P.D.S Engineering Logbook Cover (A4 Portrait).
 */

export const LOGBOOK_VIEWBOX_WIDTH = 1240;
export const LOGBOOK_VIEWBOX_HEIGHT = 1754;

export interface LogbookCoverContent {
  teamNumber: string;
  institutionSubtitle: string;
  projectAcronym: string;
  projectFullName: string;
  systemHighlights: string;
  leftCardLabel: string;
  leftCardItems: string[];
  unitCardTitle: string;
  unitCardSpecs: string;
  studentRoleLabel: string;
  studentName: string;
  studentNo: string;
  logbookHeading: string;
  logbookSublabel: string;
  footerCaption: string;
  showMpdsUnitBadge: boolean;
  showSideMotorGraphics: boolean;
}

export const DEFAULT_LOGBOOK_COVER_CONTENT: LogbookCoverContent = {
  teamNumber: 'TEAM 10334',
  institutionSubtitle: 'STEM EGYPT  ·  CAPSTONE ENGINEERING',
  projectAcronym: 'M.P.D.S',
  projectFullName: 'MOTOR PREDICTIVE DIAGNOSIS SYSTEM',
  systemHighlights:
    'PICO W  ·  ADXL345 VIBRATION  ·  SCT-013 CURRENT  ·  92.63% AI ACCURACY',
  leftCardLabel: 'DIAGNOSTIC TARGETS',
  leftCardItems: [
    'Bearing Wear & Inner-Race Faults',
    'Broken Rotor Bar Harmonics',
    'Shaft Misalignment & Load Spike',
    'Edge FFT + Cloud Telemetry',
  ],
  unitCardTitle: 'M.P.D.S UNIT',
  unitCardSpecs: '104 × 92 × 28.9 mm',
  studentRoleLabel: 'CAPSTONE ENGINEER',
  studentName: 'Anas Hessen',
  studentNo: 'STUDENT NO: 1024077',
  logbookHeading: 'LOGBOOK',
  logbookSublabel: 'ENGINEERING RECORD',
  footerCaption:
    'TEAM 10334  ·  INDUSTRIAL AC MOTOR PREDICTIVE MAINTENANCE  ·  CAPSTONE PROJECT',
  showMpdsUnitBadge: true,
  showSideMotorGraphics: true,
};

export function validateLogbookCoverContent(content: LogbookCoverContent): string[] {
  const issues: string[] = [];
  if (!content.teamNumber.trim()) issues.push('Team number is required.');
  if (!content.projectAcronym.trim()) issues.push('Project acronym is required.');
  if (!content.studentName.trim()) issues.push('Student name is required.');
  if (!content.studentNo.trim()) issues.push('Student number is required.');
  if (!content.logbookHeading.trim()) issues.push('Logbook heading is required.');
  if (content.studentName.trim().length > 28) {
    issues.push('Student name exceeds single-line nameplate width (max 28 chars).');
  }
  return issues;
}
