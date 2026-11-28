import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import type { Screen, Verdict } from "./types";

export type Tab = "evidence" | "suspects" | "notes" | "report";

export const screenAtom = atom<Screen>("start");
export const tabAtom = atom<Tab>("evidence");
export const activeSuspectAtom = atom<string | null>(null);
export const interviewedAtom = atom<string[]>([]);
export const verdictAtom = atom<Verdict | null>(null);
export const notesAtom = atomWithStorage("ddm-notes", "");
