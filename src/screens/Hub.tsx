import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useEffect, useState } from "react";
import { getCalls } from "../api";
import { unlockAudio } from "../audio";
import { CASE } from "../case";
import { activeSuspectAtom, interviewedAtom, notesAtom, screenAtom, tabAtom, type Tab } from "../state";
import type { Evidence, Suspect } from "../types";
import { btnPrimary, Confirm, Icon, Img, label, type IconName } from "../ui";

const TABS: { id: Tab; name: string; icon: IconName }[] = [
  { id: "evidence", name: "Evidence", icon: "search" },
  { id: "suspects", name: "Suspects", icon: "users" },
  { id: "notes", name: "Notes", icon: "pen" },
  { id: "report", name: "Report", icon: "phone" },
];

export default function Hub() {
  const [tab, setTab] = useAtom(tabAtom);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <header className="px-5 pb-3 pt-1">
        <p className={label}>Case file</p>
        <h1 className="font-display text-2xl font-bold leading-tight">{CASE.title}</h1>
        <p className="text-sm text-fog">Victim: {CASE.victim}</p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        {tab === "evidence" && <EvidenceTab />}
        {tab === "suspects" && <SuspectsTab />}
        {tab === "notes" && <NotesTab />}
        {tab === "report" && <ReportTab />}
      </div>

      <nav className="grid grid-cols-4 border-t border-slate bg-charcoal pb-5 pt-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`relative flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
              tab === t.id ? "text-brass" : "text-fog"
            }`}
          >
            {tab === t.id && <span className="absolute inset-x-5 top-0 h-0.5 bg-brass" />}
            <Icon name={t.icon} className="size-5" />
            {t.name}
          </button>
        ))}
      </nav>
    </div>
  );
}

function EvidenceTab() {
  const [open, setOpen] = useState<{ ev: Evidence; idx: number } | null>(null);
  return (
    <>
      <div className="grid grid-cols-2 gap-4 pt-2">
        {CASE.evidence.map((ev, i) => (
          <button
            key={ev.id}
            onClick={() => setOpen({ ev, idx: i })}
            className={`text-left transition active:scale-[.97] ${i % 2 ? "rotate-1" : "-rotate-1"}`}
          >
            <div className="rounded-sm bg-parchment p-1.5 shadow-[0_10px_30px_rgba(0,0,0,.6)]">
              <Img src={ev.image} alt={ev.name} className="aspect-square w-full" />
            </div>
            <p className={`mt-2 ${label}`}>Exhibit {String.fromCharCode(65 + i)}</p>
            <p className="font-display font-bold leading-tight">{ev.name}</p>
          </button>
        ))}
      </div>

      {open && (
        <div className="absolute inset-0 z-20 flex items-end bg-black/70" onClick={() => setOpen(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88%] w-full animate-rise overflow-y-auto rounded-t-3xl bg-parchment p-5 pb-8 text-ink"
          >
            <div className="flex items-start justify-between">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-blood">
                Exhibit {String.fromCharCode(65 + open.idx)}
              </p>
              <button onClick={() => setOpen(null)} aria-label="Close" className="text-ink/60">
                <Icon name="x" />
              </button>
            </div>
            <Img src={open.ev.image} alt={open.ev.name} className="mt-3 aspect-square w-full rounded-lg" />
            <h2 className="mt-4 font-display text-2xl font-bold">{open.ev.name}</h2>
            <p className="mt-2">{open.ev.description}</p>
            <p className="mt-3 border-t border-brass pt-3 text-sm italic text-ink/70">{open.ev.context}</p>
          </div>
        </div>
      )}
    </>
  );
}

function SuspectsTab() {
  const setScreen = useSetAtom(screenAtom);
  const setActive = useSetAtom(activeSuspectAtom);
  const [interviewed, setInterviewed] = useAtom(interviewedAtom);
  const [asking, setAsking] = useState<Suspect | null>(null);

  // The server is the source of truth for who has been called (survives refresh / new tab).
  useEffect(() => {
    getCalls()
      .then((ids) => setInterviewed((a) => [...new Set([...a, ...ids])]))
      .catch(() => {});
  }, [setInterviewed]);

  const call = (s: Suspect) => {
    unlockAudio();
    setAsking(null);
    setActive(s.id);
    setScreen("interview");
  };

  return (
    <div className="flex flex-col gap-5 pt-2">
      {CASE.suspects.map((s) => {
        const done = interviewed.includes(s.id);
        return (
          <div key={s.id} className="overflow-hidden rounded-2xl border border-slate bg-charcoal">
            <div className="relative">
              <Img src={s.image} alt={s.name} className="aspect-[4/3] w-full" />
              <div className="absolute inset-0 bg-linear-to-t from-charcoal via-transparent to-transparent" />
            </div>
            <div className="p-4">
              <p className={label}>{s.role}</p>
              <h3 className="font-display text-2xl font-bold">{s.name}</h3>
              <p className="mt-1 text-sm italic text-fog">“{s.oneLiner}”</p>
              <button className={`${btnPrimary} mt-4 w-full`} disabled={done} onClick={() => setAsking(s)}>
                {done ? "Call ended · No calls left" : `Call ${s.name.split(" ")[0]}`}
              </button>
            </div>
          </div>
        );
      })}

      {asking && (
        <Confirm
          title={`You only get one call with ${asking.name}. Ready?`}
          confirm="Call now"
          cancel="Not yet"
          onConfirm={() => call(asking)}
          onCancel={() => setAsking(null)}
        />
      )}
    </div>
  );
}

function NotesTab() {
  const [notes, setNotes] = useAtom(notesAtom);
  return (
    <div className="flex h-full min-h-80 flex-col pt-2">
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Detective's notebook — timings, contradictions, hunches…"
        className="min-h-80 flex-1 resize-none rounded-lg bg-parchment p-4 font-mono text-sm leading-7 text-ink placeholder:text-ink/40 [background-image:repeating-linear-gradient(transparent,transparent_27px,rgba(201,162,39,.45)_28px)]"
      />
    </div>
  );
}

function ReportTab() {
  const setScreen = useSetAtom(screenAtom);
  const interviewed = useAtomValue(interviewedAtom);
  const left = CASE.suspects.length - interviewed.length;
  return (
    <div className="flex flex-col gap-4 pt-2">
      <p className="text-fog">
        When you're ready, phone the inspector and tell him everything in one go:
      </p>
      {[
        ["Who", "Who killed the victim?"],
        ["Weapon", "What was used?"],
        ["How", "How did it happen?"],
        ["Why", "What was the motive?"],
      ].map(([k, q]) => (
        <div key={k} className="rounded-lg bg-parchment px-4 py-3 text-ink shadow-[0_6px_20px_rgba(0,0,0,.5)]">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-blood">{k}</p>
          <p className="font-display text-lg font-semibold">{q}</p>
        </div>
      ))}
      {left > 0 && (
        <p className="font-mono text-[11px] uppercase tracking-widest text-fog">
          {left} suspect{left > 1 ? "s" : ""} not yet interviewed
        </p>
      )}
      <button className={`${btnPrimary} w-full`} onClick={() => setScreen("report")}>
        Call the Inspector
      </button>
    </div>
  );
}
