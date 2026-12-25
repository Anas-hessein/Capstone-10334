/**
 * Grounded roster and layout configuration for Team 10334 — M.P.D.S
 * Capstone Member ID Badges (matching the 198.75 × 283.5 pt portrait card spec).
 */

export const ID_CARD_VIEWBOX_WIDTH = 795;
export const ID_CARD_VIEWBOX_HEIGHT = 1134;

export type TeamMemberKey = 'salem' | 'hamdy' | 'anas';

export interface TeamMemberIdCard {
  key: TeamMemberKey;
  fullName: string;
  studentId: string;
  roleLabel: string;
  teamNumber: string;
  projectAcronym: string;
  footerLabel: string;
  showLanyardSlot: boolean;
  showMotorAccents: boolean;
}

export const DEFAULT_TEAM_MEMBER_IDS: TeamMemberIdCard[] = [
  {
    key: 'salem',
    fullName: 'SALEM AHMED',
    studentId: '1024090',
    roleLabel: 'CAPSTONE ENGINEER  ·  TEAM 10334',
    teamNumber: 'TEAM 10334',
    projectAcronym: 'M.P.D.S',
    footerLabel: 'MOTOR PREDICTIVE DIAGNOSIS SYSTEM  ·  STEM EGYPT',
    showLanyardSlot: true,
    showMotorAccents: true,
  },
  {
    key: 'hamdy',
    fullName: 'MOHAMED HAMDY',
    studentId: '1024122',
    roleLabel: 'CAPSTONE ENGINEER  ·  TEAM 10334',
    teamNumber: 'TEAM 10334',
    projectAcronym: 'M.P.D.S',
    footerLabel: 'MOTOR PREDICTIVE DIAGNOSIS SYSTEM  ·  STEM EGYPT',
    showLanyardSlot: true,
    showMotorAccents: true,
  },
  {
    key: 'anas',
    fullName: 'ANAS HESSEN',
    studentId: '1024077',
    roleLabel: 'CAPSTONE ENGINEER  ·  TEAM 10334',
    teamNumber: 'TEAM 10334',
    projectAcronym: 'M.P.D.S',
    footerLabel: 'MOTOR PREDICTIVE DIAGNOSIS SYSTEM  ·  STEM EGYPT',
    showLanyardSlot: true,
    showMotorAccents: true,
  },
];

export function getMemberNameFontSize(fullName: string): number {
  const len = fullName.trim().length;
  if (len <= 11) return 76;
  if (len <= 14) return 66;
  if (len <= 18) return 56;
  return 48;
}

export function validateTeamMemberIdCard(card: TeamMemberIdCard): string[] {
  const issues: string[] = [];
  if (!card.fullName.trim()) issues.push('Member name is required.');
  if (!card.studentId.trim()) issues.push('Student ID number is required.');
  if (!card.teamNumber.trim()) issues.push('Team number is required.');
  if (!card.projectAcronym.trim()) issues.push('Project acronym is required.');
  return issues;
}
