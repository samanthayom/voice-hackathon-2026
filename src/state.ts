import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import type { Screen, Verdict } from "./types";

export type Tab = "evidence" | "suspects" | "notes" | "report";

// dev shortcut: open with #call or #report to jump straight to that section
const entry: Record<string, Screen> = { "#call": "call", "#report": "report" };
export const screenAtom = atom<Screen>(entry[location.hash] ?? "start");
export const tabAtom = atom<Tab>("evidence");
export const activeSuspectAtom = atom<string | null>(null);
export const interviewedAtom = atom<string[]>([]);
export const verdictAtom = atom<Verdict | null>(null);
export const notesAtom = atomWithStorage("ddm-notes", "");
