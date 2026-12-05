export type Report = {
  name: string | null;
  age: number | null;
  region: string | null;
  last_seen: string | null;
};

export type FoundPerson = {
  id: string;
  name: string;
  age: number;
  gender: "ذكر" | "أنثى";
  region: string;
  center: string;
  registeredAt: string;
  note?: string;
  addedByUser?: boolean;
};

export type ExtractSource = "ai" | "rules";

export type ExtractResponse = {
  report: Report;
  source: ExtractSource;
  aiError?: string;
};

export type Match = {
  person: FoundPerson;
  score: number;
  nameScore: number;
  ageDiff: number | null;
  sameRegion: boolean;
};
