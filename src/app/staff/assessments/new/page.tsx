"use client";

import { useActionState } from "react";
import { createAssessmentAction, type CreateAssessmentState } from "@/app/staff/assessments/new/actions";
import { useEffect, useState } from "react";

type AssignmentOption = { classroomId: string; classroomName: string; subjectId: string; subjectCode: string; subjectName: string };

export default function NewAssessmentPage() {
  const [state, action, pending] = useActionState<CreateAssessmentState, FormData>(createAssessmentAction, {});
  const [options, setOptions] = useState<AssignmentOption[]>([]);
  const [selected, setSelected] = useState<string>("");

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/staff/teaching-assignments", { cache: "no-store" });
      const json = (await res.json()) as { ok: boolean; data?: { items: AssignmentOption[] } };
      if (json.ok && json.data) {
        setOptions(json.data.items);
        if (json.data.items.length) setSelected(`${json.data.items[0].classroomId}:${json.data.items[0].subjectId}`);
      }
    })();
  }, []);

  const selectedParts = selected.split(":");
  const classroomId = selectedParts[0] || "";
  const subjectId = selectedParts[1] || "";

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">New assessment</h2>
      <p className="mt-1 text-sm text-zinc-600">Create an assignment, test (CA), or exam.</p>

      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="classroomId" value={classroomId} />
        <input type="hidden" name="subjectId" value={subjectId} />

        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-sm font-medium">Class & subject</span>
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10"
          >
            {options.map((o) => (
              <option key={`${o.classroomId}:${o.subjectId}`} value={`${o.classroomId}:${o.subjectId}`}>
                {o.classroomName} • {o.subjectName} ({o.subjectCode})
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Type</span>
          <select name="type" className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10">
            <option value="ASSIGNMENT">Assignment</option>
            <option value="TEST">Test (CA)</option>
            <option value="EXAM">Exam</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Duration (minutes)</span>
          <input
            name="durationMinutes"
            type="number"
            min={1}
            placeholder="Required for tests/exams"
            className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </label>

        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-sm font-medium">Title</span>
          <input name="title" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-sm font-medium">Description</span>
          <textarea name="description" className="min-h-[96px] rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Starts at (optional)</span>
          <input name="startsAt" type="datetime-local" className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Ends at (optional)</span>
          <input name="endsAt" type="datetime-local" className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        {state.error ? (
          <div className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{state.error}</div>
        ) : null}

        <div className="sm:col-span-2">
          <button disabled={pending} className="h-11 rounded-lg bg-zinc-900 px-4 text-white hover:bg-zinc-800 disabled:opacity-60">
            {pending ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
    </section>
  );
}

