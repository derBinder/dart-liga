export const BASE = "https://bdv-dart.liga.nu/cgi-bin/WebObjects/nuLigaDARTDE.woa/wa";
export const CLUB = 2362;

const url = (page: string, params: Record<string, string | number>) =>
  `${BASE}/${page}?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`;
const deDate = (iso: string) => iso.split("-").reverse().join(".");

export const nuliga = {
  clubTeams: () => url("clubTeams", { club: CLUB }),
  clubInfo: () => url("clubInfoDisplay", { club: CLUB }),
  clubMeetings: (from: string, to: string) =>
    url("clubMeetings", {
      club: CLUB,
      searchType: 1,
      searchTimeRangeFrom: deDate(from),
      searchTimeRangeTo: deDate(to),
    }),
  groupPage: (championship: string, groupId: number) => url("groupPage", { championship, group: groupId }),
  ranking: (type: "rankingPoints" | "ranking180" | "rankingHighFinishes", championship: string, groupId: number) =>
    url("groupPortrait", { site: "GroupPortraitPage", displayTyp: "gesamt", type, championship, group: groupId }),
  report: (r: { meetingId: number; championship: string; groupId: number }) =>
    url("clubMeetingReport", { meeting: r.meetingId, championship: r.championship, club: CLUB, group: r.groupId }),
  playerPortrait: (season: string, personId: number) =>
    url("playerPortrait", { federation: "BDV", season, person: personId }),
  courtInfo: (locationId: number) => url("courtInfo", { federation: "BDV", location: locationId }),
};

/** 'MFr 2026/27' -> '2026/27' */
export const seasonOf = (championship: string) => championship.split(" ").at(-1)!;

const DH = "https://darthelfer.nl-soft.de/api/public";
export const DARTHELFER_LIST = `${DH}/tournaments`;
export const darthelferOperator = (id: string) => `${DH}/eventoperator/${encodeURIComponent(id)}`;
export const K3_ROTH = "https://backend3.3k-darts.com/2k-backend3/api/v1/frontend/event?mandantKey=1674";
