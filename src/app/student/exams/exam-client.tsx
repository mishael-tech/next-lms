"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type ExamData = {
  assessment: { id: string; title: string; description: string | null; type: "TEST" | "EXAM"; subject: { code: string; name: string } };
  attempt: { id: string; remainingSec: number; submittedAt: string | null; tabSwitches: number; score: number };
  questions: { id: string; prompt: string; points: number; options: { id: string; text: string }[] }[];
};

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ExamClient({ assessmentId }: { assessmentId: string }) {
  const [data, setData] = useState<ExamData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [submitting, setSubmitting] = useState(false);
  const [tabSwitches, setTabSwitches] = useState(0);
  const tabSwitchesRef = useRef(0);
  const autoSubmittedRef = useRef(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/student/exams/${assessmentId}`, { cache: "no-store" });
    const json = (await res.json()) as { ok: boolean; data?: ExamData; error?: { message: string } };
    if (!json.ok || !json.data) {
      setError(json.error?.message ?? "Failed to load exam.");
      return;
    }
    setError(null);
    setData(json.data);
    setRemaining(json.data.attempt.remainingSec);
    tabSwitchesRef.current = 0;
    setTabSwitches(0);
    const initial: Record<string, string | null> = {};
    for (const q of json.data.questions) initial[q.id] = null;
    setAnswers(initial);
  }, [assessmentId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  useEffect(() => {
    if (!data) return;

    const onVis = () => {
      if (document.visibilityState === "hidden") {
        tabSwitchesRef.current += 1;
        setTabSwitches(tabSwitchesRef.current);
      }
    };
    const onBlur = () => {
      tabSwitchesRef.current += 1;
      setTabSwitches(tabSwitchesRef.current);
    };

    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
    };
  }, [data]);

  const submit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/student/exams/${assessmentId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers, tabSwitches: tabSwitchesRef.current }),
      });
      const json = (await res.json()) as { ok: boolean; data?: { score: number }; error?: { message: string } };
      if (!json.ok) {
        setError(json.error?.message ?? "Submission failed.");
        return;
      }
      setError(null);
      await load();
    } finally {
      setSubmitting(false);
    }
  }, [assessmentId, answers, load, submitting]);

  useEffect(() => {
    if (!data) return;
    if (data.attempt.submittedAt) return;
    if (remaining <= 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      void submit();
      return;
    }
    const t = window.setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => window.clearInterval(t);
  }, [data, remaining, submit]);

  const totalPoints = useMemo(() => data?.questions.reduce((acc, q) => acc + q.points, 0) ?? 0, [data]);

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
        <div className="text-sm font-semibold text-red-900">Cannot open exam</div>
        <p className="mt-1 text-sm text-red-900/80">{error}</p>
      </div>
    );
  }
  if (!data) return <div className="rounded-2xl border bg-white p-5">Loading…</div>;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-xs font-medium text-zinc-500">
              {data.assessment.subject.name} ({data.assessment.subject.code}) • {data.assessment.type}
            </div>
            <h2 className="mt-1 text-lg font-semibold text-zinc-900">{data.assessment.title}</h2>
            {data.assessment.description ? <p className="mt-1 text-sm text-zinc-600">{data.assessment.description}</p> : null}
          </div>
          <div className="rounded-xl border bg-zinc-50 px-4 py-3">
            <div className="text-xs font-medium text-zinc-600">Time remaining</div>
            <div className="mt-1 text-xl font-semibold tabular-nums text-zinc-900">{fmt(remaining)}</div>
            <div className="mt-1 text-xs text-zinc-600">Tab switches: {tabSwitches}</div>
          </div>
        </div>
      </section>

      {data.attempt.submittedAt ? (
        <section className="rounded-2xl border bg-emerald-50 p-5">
          <div className="text-sm font-semibold text-emerald-900">Submitted</div>
          <p className="mt-1 text-sm text-emerald-900/80">
            Score: <span className="font-semibold">{data.attempt.score}</span> / {totalPoints}
          </p>
        </section>
      ) : null}

      <section className="rounded-2xl border bg-white p-5">
        <div className="space-y-6">
          {data.questions.map((q, idx) => (
            <div key={q.id} className="rounded-xl border p-4">
              <div className="text-xs font-medium text-zinc-500">
                Question {idx + 1} • {q.points} pt{q.points === 1 ? "" : "s"}
              </div>
              <div className="mt-1 text-sm font-medium text-zinc-900">{q.prompt}</div>
              <div className="mt-3 grid gap-2">
                {q.options.map((o) => (
                  <label key={o.id} className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 hover:bg-zinc-50">
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      value={o.id}
                      checked={answers[q.id] === o.id}
                      onChange={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}
                    />
                    <span className="text-sm text-zinc-800">{o.text}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            disabled={submitting || !!data.attempt.submittedAt}
            onClick={() => void submit()}
            className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            {submitting ? "Submitting…" : "Submit"}
          </button>
          <div className="text-xs text-zinc-500">Auto-submits when timer hits 00:00.</div>
        </div>
      </section>
    </div>
  );
}

