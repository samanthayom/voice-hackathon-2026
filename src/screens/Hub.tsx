import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { Fragment, useEffect, useRef, useState } from "react";
import { getCalls } from "../api";
import { playClip, unlockAudio } from "../audio";
import { CASE } from "../case";
import { activeSuspectAtom, interviewedAtom, notesAtom, screenAtom, tabAtom, type Tab } from "../state";
import type { Attachment, Evidence, Suspect } from "../types";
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
        <p className={label}>{CASE.title}</p>
        <h1 className="font-display text-2xl font-bold leading-tight">Case File: {CASE.victim}</h1>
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
            {t.id === "evidence" ? `${t.name} (${CASE.evidence.length})` : t.id === "suspects" ? `${t.name} (${CASE.suspects.length})` : t.name}
          </button>
        ))}
      </nav>
    </div>
  );
}

const exhibit = (i: number) => `Exhibit ${String.fromCharCode(65 + i)}`;

function EvidenceTab() {
  const [open, setOpen] = useState<{ ev: Evidence; idx: number } | null>(null);
  const n = CASE.evidence.length;
  return (
    <>
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 pt-2">
        {CASE.evidence.map((ev, i) => (
          <button
            key={ev.id}
            onClick={() => setOpen({ ev, idx: i })}
            className={`text-left transition active:scale-[.97] ${i % 2 ? "rotate-1" : "-rotate-1"} ${
              i === n - 1 && n % 2 ? "col-span-2" : ""
            }`}
          >
            <div className="relative rounded-sm bg-parchment p-1.5 shadow-[0_10px_30px_rgba(0,0,0,.6)]">
              <Img src={ev.image} alt={ev.name} className="aspect-[3/2] w-full object-top" />
              {ev.audio && (
                <span className="absolute bottom-3 right-3 grid size-8 place-items-center rounded-full bg-ink/80 text-brass">
                  <Icon name="play" className="size-4" />
                </span>
              )}
            </div>
            <p className={`mt-2 ${label}`}>
              {exhibit(i)} · {ev.type}
            </p>
            <p className="font-display font-bold leading-tight">{ev.name}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-fog">{ev.summary}</p>
          </button>
        ))}
      </div>

      {open && <EvidenceSheet ev={open.ev} idx={open.idx} onClose={() => setOpen(null)} />}
    </>
  );
}

function EvidenceSheet({ ev, idx, onClose }: { ev: Evidence; idx: number; onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-20 flex items-end bg-black/70" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88%] w-full animate-rise overflow-y-auto rounded-t-3xl bg-parchment p-5 pb-8 text-ink"
      >
        <div className="flex items-start justify-between">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-blood">
            {exhibit(idx)} · {ev.type}
          </p>
          <button onClick={onClose} aria-label="Close" className="-m-2 p-2 text-ink/60">
            <Icon name="x" />
          </button>
        </div>
        <Img src={ev.image} alt={ev.name} className="mt-3 max-h-80 w-full rounded-lg bg-ink object-contain!" />
        <h2 className="mt-4 font-display text-2xl font-bold leading-tight">{ev.name}</h2>
        <p className="mt-2 leading-relaxed">{ev.description}</p>

        {ev.audio && <VoiceNote {...ev.audio} />}
        {ev.attachments?.map((a, i) => <AttachmentView key={i} a={a} />)}

        {ev.note && (
          <div className="mt-4 border-t border-brass pt-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-blood">{ev.note.label}</p>
            <p className="mt-1 text-sm italic text-ink/80">{ev.note.text}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function VoiceNote({ src, duration, transcript }: NonNullable<Evidence["audio"]>) {
  const [state, setState] = useState<"idle" | "playing" | "error">("idle");
  const clip = useRef<ReturnType<typeof playClip> | null>(null);
  useEffect(() => () => clip.current?.stop(), []);

  const toggle = () => {
    if (state === "playing") {
      clip.current?.stop();
      setState("idle");
      return;
    }
    const c = playClip(src);
    clip.current = c;
    setState("playing");
    c.done.then(
      () => setState("idle"),
      () => setState("error"),
    );
  };

  return (
    <div className="mt-4 rounded-2xl bg-ink p-3 text-parchment">
      <div className="flex items-center gap-3">
        <button
          onClick={toggle}
          aria-label={state === "playing" ? "Stop voice note" : "Play voice note"}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-brass text-ink transition active:scale-95"
        >
          <Icon name={state === "playing" ? "stop" : "play"} className="size-5" />
        </button>
        <div className="flex h-8 flex-1 items-center gap-[3px]" aria-hidden>
          {BARS.map((h, i) => (
            <span
              key={i}
              className={`w-[3px] origin-center rounded-full ${state === "playing" ? "animate-wave bg-signal" : "bg-fog/50"}`}
              style={{ height: `${h}%`, animationDelay: `${(i % 5) * 110}ms` }}
            />
          ))}
        </div>
        <span className="font-mono text-xs text-fog">{duration}</span>
      </div>
      {state === "error" && <p className="mt-2 font-mono text-[11px] text-blood-bright">Audio unavailable. Transcript below.</p>}
      <p className="mt-3 border-t border-slate pt-3 text-sm italic leading-relaxed text-parchment/90">“{transcript}”</p>
    </div>
  );
}

const BARS = [30, 55, 80, 45, 95, 60, 35, 70, 100, 50, 75, 40, 85, 55, 30, 65, 90, 45, 70, 35, 60, 25];

function AttachmentView({ a }: { a: Attachment }) {
  if (a.kind === "receipt")
    return (
      <div className="mx-auto mt-4 max-w-64 rotate-[-0.5deg] border border-dashed border-ink/30 bg-white/50 px-4 py-3 font-mono text-xs leading-5 shadow-[0_6px_16px_rgba(0,0,0,.15)]">
        <p className="text-center font-bold uppercase tracking-widest">{a.shop}</p>
        <p className="text-center text-ink/60">{a.when}</p>
        <div className="my-2 border-t border-dashed border-ink/30" />
        {a.items.map((it) => (
          <p key={it.item} className="flex justify-between gap-2">
            <span>{it.item}</span>
            {it.price && <span>{it.price}</span>}
          </p>
        ))}
        {a.total && (
          <p className="mt-1 flex justify-between border-t border-dashed border-ink/30 pt-1 font-bold">
            <span>TOTAL</span>
            <span>{a.total}</span>
          </p>
        )}
        <div className="my-2 border-t border-dashed border-ink/30" />
        <p className="text-ink/70">Paid: {a.paidBy}</p>
        {a.footnote && <p className="mt-2 font-sans text-[11px] italic leading-4 text-ink/70">{a.footnote}</p>}
      </div>
    );

  if (a.kind === "log")
    return (
      <div className="mt-4 overflow-hidden rounded-lg border border-ink/20 bg-white/50">
        <p className="border-b border-ink/20 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/70">{a.title}</p>
        <table className="w-full font-mono text-[11px]">
          <thead>
            <tr className="text-left text-ink/60">
              {a.columns.map((c) => (
                <th key={c} className="px-3 py-1.5 font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {a.rows.map((r) => (
              <tr key={r.join()} className="border-t border-ink/10 bg-brass-light/45">
                {r.map((cell, i) => (
                  <td key={i} className="px-3 py-1.5">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-ink/20 bg-white/50 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-ink/20 px-3 py-2.5 text-xs">
        {(
          [
            ["From", a.from],
            ["To", a.to],
            ["Sent", a.sent],
            ["Subject", a.subject],
          ] as const
        ).map(([k, v]) => (
          <Fragment key={k}>
            <dt className="font-mono uppercase tracking-wider text-ink/50">{k}</dt>
            <dd className={k === "Subject" ? "font-semibold" : ""}>{v}</dd>
          </Fragment>
        ))}
      </dl>
      <div className="space-y-2 px-3 py-3 leading-relaxed">
        {a.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </div>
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
