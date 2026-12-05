"use client";
import type { FoundPerson, Report } from "./types.ts";

const FOUND_KEY = "wasl.found.v1";
const REPORTS_KEY = "wasl.reports.v1";

export type SavedReport = Report & { id: string; createdAt: string };

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}

export const loadFound = () => read<FoundPerson>(FOUND_KEY);
export const saveFound = (list: FoundPerson[]) => write(FOUND_KEY, list);
export const loadReports = () => read<SavedReport>(REPORTS_KEY);
export const saveReports = (list: SavedReport[]) => write(REPORTS_KEY, list);

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}
