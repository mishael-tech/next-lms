import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";

export default async function AdminAuditLogsPage() {
  await requireRole("ADMIN");
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { id: true, action: true, target: true, createdAt: true, user: { select: { email: true, role: true } }, meta: true },
  });

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">Audit logs</h2>
      <p className="mt-1 text-sm text-zinc-600">Latest admin/system actions (last 200).</p>

      <div className="mt-4 space-y-2">
        {logs.map((l) => (
          <div key={l.id} className="rounded-xl border bg-zinc-50 p-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm font-semibold text-zinc-900">{l.action}</div>
              <div className="text-xs text-zinc-600">{new Date(l.createdAt).toLocaleString()}</div>
            </div>
            <div className="mt-1 text-xs text-zinc-600">
              Actor: {l.user ? `${l.user.email} (${l.user.role})` : "system"} {l.target ? `• Target: ${l.target}` : ""}
            </div>
          </div>
        ))}
        {!logs.length ? <div className="rounded-xl border bg-zinc-50 p-4 text-sm text-zinc-700">No logs.</div> : null}
      </div>
    </section>
  );
}

