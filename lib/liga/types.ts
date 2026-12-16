export type Numeral = "I" | "II" | "III" | "IV" | "V" | "VI";

export interface RothTeam {
  name: string;
  numeral: Numeral;
  slug: string; // 'roth-1'..'roth-6'
  league: string; // '5. Bezirksliga G'
  groupId: number;
  rank: number | null;
  points: string | null;
}

export interface Season {
  label: string; // 'Mittelfranken 2026/27'
  championship: string; // 'MFr 2026/27'
  from: string; // '2026-07-01'
  to: string; // '2027-06-30'
  teams: RothTeam[];
}

export interface Venue {
  code: string;
  name: string | null;
  locationId: number | null;
}

export interface ExternalLink {
  source: "darthelfer" | "3k";
  url: string;
  live: boolean;
}

export interface Match {
  key: string; // `${groupId}|${home}|${away}`
  groupId: number;
  league: string;
  date: string; // 'YYYY-MM-DD'
  time: string | null; // 'HH:MM'
  rescheduledFrom: { date: string; time: string } | null;
  venue: Venue | null;
  home: string;
  away: string;
  rothSlug: string;
  rothIsHome: boolean;
  score: { home: number; away: number } | null;
  marker: "NA" | "W" | null;
  approved: boolean;
  report: { meetingId: number; championship: string; groupId: number } | null;
  links: ExternalLink[];
}

export interface SeasonSnapshot {
  fetchedAt: string; // ISO
  season: Season;
  matches: Match[];
}

export class ParseError extends Error {}
