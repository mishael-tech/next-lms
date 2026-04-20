"use client";

import { useActionState, useEffect, useState } from "react";
import { deleteMaterialAction, uploadMaterialAction, type MaterialActionState } from "@/app/staff/materials/actions";

type AssignmentOption = { classroomId: string; classroomName: string; subjectId: string; subjectCode: string; subjectName: string };
type MaterialItem = { id: string; title: string; description: string | null; fileUrl: string; createdAt: string; classroomName: string; subjectCode: string; subjectName: string };

export default function StaffMaterialsPage() {
  const [state, action, pending] = useActionState<MaterialActionState, FormData>(uploadMaterialAction, {});
  const [options, setOptions] = useState<AssignmentOption[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [materials, setMaterials] = useState<MaterialItem[]>([]);

  async function load() {
    const a = await fetch("/api/staff/teaching-assignments", { cache: "no-store" }).then((r) => r.json());
    if (a.ok) {
      setOptions(a.data.items);
      if (a.data.items.length) setSelected(`${a.data.items[0].classroomId}:${a.data.items[0].subjectId}`);
    }

    const m = await fetch("/api/staff/materials", { cache: "no-store" }).then((r) => r.json());
    if (m.ok) setMaterials(m.data.items);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);

  const parts = selected.split(":");
  const classroomId = parts[0] || "";
  const subjectId = parts[1] || "";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900">Materials</h2>
        <p className="mt-1 text-sm text-zinc-600">Upload study materials for your class & subject.</p>

        <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="classroomId" value={classroomId} />
          <input type="hidden" name="subjectId" value={subjectId} />

          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-sm font-medium">Class & subject</span>
            <select value={selected} onChange={(e) => setSelected(e.target.value)} className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10">
              {options.map((o) => (
                <option key={`${o.classroomId}:${o.subjectId}`} value={`${o.classroomId}:${o.subjectId}`}>
                  {o.classroomName} • {o.subjectName} ({o.subjectCode})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-sm font-medium">Title</span>
            <input name="title" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
          </label>

          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-sm font-medium">Description (optional)</span>
            <textarea name="description" className="min-h-[84px] rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-900/10" />
          </label>

          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-sm font-medium">File</span>
            <input name="file" type="file" accept="image/*" required className="h-11 rounded-lg border bg-white px-3 py-2" />
            <span className="text-xs text-zinc-500">For now: image uploads only (PNG/JPG/WebP). PDFs next.</span>
          </label>

          {state.error ? <div className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{state.error}</div> : null}

          <div className="sm:col-span-2">
            <button disabled={pending} className="h-11 rounded-lg bg-zinc-900 px-4 text-white hover:bg-zinc-800 disabled:opacity-60">
              {pending ? "Uploading…" : "Upload"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Recent uploads</h3>
        <div className="mt-4 space-y-3">
          {materials.length ? (
            materials.map((m) => (
              <div key={m.id} className="rounded-xl border p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-900">{m.title}</div>
                    <div className="mt-1 text-xs text-zinc-600">
                      {m.classroomName} • {m.subjectName} ({m.subjectCode}) • {new Date(m.createdAt).toLocaleString()}
                    </div>
                    {m.description ? <p className="mt-2 text-sm text-zinc-700">{m.description}</p> : null}
                    <a className="mt-2 inline-block text-sm font-medium text-zinc-900 underline underline-offset-4" href={m.fileUrl} target="_blank" rel="noreferrer">
                      Open file
                    </a>
                  </div>
                  <form action={deleteMaterialAction.bind(null, m.id)}>
                    <button className="h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-900 hover:bg-red-100">
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No materials yet.</div>
          )}
        </div>
      </section>
    </div>
  );
}

