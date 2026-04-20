"use client";

import { useState } from "react";

export default function StaffGradebookPage() {
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setStatus(null);
    try {
      const payload = {
        admissionNo: String(formData.get("admissionNo") ?? ""),
        subjectCode: String(formData.get("subjectCode") ?? ""),
        assignmentScore: Number(formData.get("assignmentScore") ?? 0),
        testScore: Number(formData.get("testScore") ?? 0),
        examScore: Number(formData.get("examScore") ?? 0),
      };

      const res = await fetch("/api/staff/results", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; data?: { result: { totalScore: number; grade: string } }; error?: { message: string } };
      if (!json.ok) {
        setStatus(json.error?.message ?? "Failed.");
        return;
      }
      setStatus(`Saved. Total: ${json.data?.result.totalScore} Grade: ${json.data?.result.grade}`);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">Gradebook</h2>
      <p className="mt-1 text-sm text-zinc-600">Strict validation: CA max 30, Exam max 70, Total max 100.</p>

      <form
        action={(fd) => {
          void onSubmit(fd);
        }}
        className="mt-4 grid gap-4 sm:grid-cols-2"
      >
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Admission no</span>
          <input name="admissionNo" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Subject code</span>
          <input name="subjectCode" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Assignment (part of CA)</span>
          <input name="assignmentScore" type="number" min={0} required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Test (part of CA)</span>
          <input name="testScore" type="number" min={0} required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-sm font-medium">Exam</span>
          <input name="examScore" type="number" min={0} required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        {status ? (
          <div className="sm:col-span-2 rounded-lg border bg-zinc-50 p-3 text-sm text-zinc-800">{status}</div>
        ) : null}

        <div className="sm:col-span-2">
          <button disabled={pending} className="h-11 rounded-lg bg-zinc-900 px-4 text-white hover:bg-zinc-800 disabled:opacity-60">
            {pending ? "Saving…" : "Save result"}
          </button>
        </div>
      </form>
    </section>
  );
}

