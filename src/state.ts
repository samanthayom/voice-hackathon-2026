import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import type { Screen, Verdict } from "./types";

export const screenAtom = atom<Screen>("start");
export const activeSuspectAtom = atom<string | null>(null);
export const interviewedAtom = atom<string[]>([]);
export const verdictAtom = atom<Verdict | null>(null);
export const notesAtom = atomWithStorage("ddm-notes", "");
