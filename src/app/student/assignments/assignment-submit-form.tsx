"use client";

import { useActionState } from "react";
import { submitAssignmentAction, type SubmissionState } from "@/app/student/assignments/[assessmentId]/actions";

export function AssignmentSubmitForm({ assessmentId }: { assessmentId: string }) {
  const [state, action, pending] = useActionState<SubmissionState, FormData>(submitAssignmentAction.bind(null, assessmentId), {});

  return (
    <form action={action} className="grid gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Text (optional)</span>
        <textarea name="contentText" className="min-h-[96px] rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-900/10" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">File (optional)</span>
        <input name="file" type="file" accept="image/*" className="h-11 rounded-lg border bg-white px-3 py-2" />
        <span className="text-xs text-zinc-500">For now: image uploads only.</span>
      </label>

      {state.error ? <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{state.error}</div> : null}

      <button disabled={pending} className="h-11 w-fit rounded-lg bg-zinc-900 px-4 text-white hover:bg-zinc-800 disabled:opacity-60">
        {pending ? "Submitting…" : "Submit / Re-submit"}
      </button>
    </form>
  );
}

