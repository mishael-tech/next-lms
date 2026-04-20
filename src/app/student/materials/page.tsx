"use client";

import { useEffect, useState } from "react";

type Material = { id: string; title: string; description: string | null; fileUrl: string; createdAt: string; subject: { code: string; name: string } };

export default function StudentMaterialsPage() {
  const [items, setItems] = useState<Material[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/student/materials", { cache: "no-store" });
      const json = (await res.json()) as { ok: boolean; data?: { items: Material[] }; error?: { message: string } };
      if (!json.ok) {
        setError(json.error?.message ?? "Failed to load materials.");
        return;
      }
      setError(null);
      setItems(json.data?.items ?? []);
    })();
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <div className="text-sm font-semibold text-amber-900">Materials locked</div>
        <p className="mt-1 text-sm text-amber-900/80">{error}</p>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">Study materials</h2>
      <p className="mt-1 text-sm text-zinc-600">Materials for your current class (active term).</p>

      <div className="mt-4 space-y-3">
        {items.length ? (
          items.map((m) => (
            <div key={m.id} className="rounded-xl border p-4">
              <div className="text-sm font-semibold text-zinc-900">{m.title}</div>
              <div className="mt-1 text-xs text-zinc-600">
                {m.subject.name} ({m.subject.code}) • {new Date(m.createdAt).toLocaleString()}
              </div>
              {m.description ? <p className="mt-2 text-sm text-zinc-700">{m.description}</p> : null}
              <a className="mt-2 inline-block text-sm font-medium text-zinc-900 underline underline-offset-4" href={m.fileUrl} target="_blank" rel="noreferrer">
                Open file
              </a>
            </div>
          ))
        ) : (
          <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No materials found.</div>
        )}
      </div>
    </section>
  );
}

