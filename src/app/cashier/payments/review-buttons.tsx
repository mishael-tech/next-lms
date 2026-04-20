"use client";

import { useState } from "react";

export function ReviewButtons({ paymentId }: { paymentId: string }) {
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function review(status: "APPROVED" | "REJECTED") {
    setPending(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/cashier/payments/${paymentId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as { ok: boolean; error?: { message: string } };
      if (!json.ok) {
        setMsg(json.error?.message ?? "Failed");
        return;
      }
      setMsg(status === "APPROVED" ? "Approved" : "Rejected");
      window.location.reload();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
      <div className="flex gap-2">
        <button
          disabled={pending}
          onClick={() => void review("APPROVED")}
          className="h-9 rounded-lg bg-emerald-600 px-3 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
        >
          Approve
        </button>
        <button
          disabled={pending}
          onClick={() => void review("REJECTED")}
          className="h-9 rounded-lg border px-3 text-sm font-medium text-zinc-900 hover:bg-zinc-50 disabled:opacity-60"
        >
          Reject
        </button>
      </div>
      {msg ? <div className="text-xs text-zinc-600">{msg}</div> : null}
    </div>
  );
}

