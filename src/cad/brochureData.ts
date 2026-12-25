export interface BrochureContent {
  teamNumber: string;
  // Right Cover Panel
  coverEyebrow: string;
  coverTitleLine1: string;
  coverTitleLine2: string;
  coverTagline: string;
  footerHeading: string;
  footerLine1: string;
  footerLine2: string;
  footerLine3: string;
  // Center Panel (Timeline)
  timelineTopTitle: string;
  timelineTopSub: string;
  timelinePillText: string;
  timelineBottomTitle: string;
  timelineBottomSub: string;
  // Left Panel (Contact & Info)
  reachSubtitleLine1: string;
  reachSubtitleLine2: string;
  contactRow1Label: string;
  contactRow1Value: string;
  contactRow2Label: string;
  contactRow2Value: string;
  contactRow3Label: string;
  contactRow3Value: string;
  contactRow4Label: string;
  contactRow4Value: string;
}

export const DEFAULT_BROCHURE_CONTENT: BrochureContent = {
  teamNumber: 'Team 10334',
  coverEyebrow: 'MOTOR PREDICTIVE DIAGNOSIS SYSTEM (M.P.D.S)',
  coverTitleLine1: 'SMART MOTOR',
  coverTitleLine2: 'DIAGNOSTICS',
  coverTagline: 'AI Fault Detection. Zero Unplanned Downtime.',
  footerHeading: 'Key Prototype Specs:',
  footerLine1: '92.63% System Accuracy · 86.67% AI (LOFO CV)',
  footerLine2: 'Pico W · ADXL345 · SCT-013 · 1.3" OLED',
  footerLine3: '3.3V · 0.26W Peak · 3.63s Avg · < 1 kg',

  timelineTopTitle: '01 · CAD & Signal Conditioning',
  timelineTopSub: '104×92 mm Box · 3.5mm AUX Bias Circuit',
  timelinePillText: '02 · 62-Feature FFT + Extra Trees AI',
  timelineBottomTitle: '03 · 1/3 HP Motor Bench Validation',
  timelineBottomSub: '3,200 Hz Capture · 100% Bearing Fault F1',

  reachSubtitleLine1: 'M.P.D.S Predictive Maintenance',
  reachSubtitleLine2: 'Industrial IoT Capstone Prototype',
  contactRow1Label: 'Team Members',
  contactRow1Value: 'Anas Hessen · Mohamed Hamdy · Salem Ahmed',
  contactRow2Label: 'Email Address',
  contactRow2Value: 'anaskilled40@gmail.com',
  contactRow3Label: 'Platform & Architecture',
  contactRow3Value: 'Pico W Wi-Fi HTTP + FastAPI Dashboard',
  contactRow4Label: 'Target Industrial Site',
  contactRow4Value: 'Hawamdiya Sugar Refining Plant, Giza',
};

const TEMPLATE_PLACEHOLDERS = [
  'SPACE PROPERTIES',
  'reallygreatsite',
  'Anywhere St',
  '+123-456-7890',
  'Quality Craftsman',
  'xxxxxxxx',
  'Xxxxxx',
  'BUILDING',
  'THE FUTURE',
];

export function findRemainingTemplatePlaceholders(content: BrochureContent): string[] {
  const joined = Object.values(content).join(' | ');
  return TEMPLATE_PLACEHOLDERS.filter((token) =>
    joined.toLowerCase().includes(token.toLowerCase())
  );
}
