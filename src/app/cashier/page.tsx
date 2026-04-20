import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";

export default async function CashierOverviewPage() {
  await requireRole("CASHIER");
  const pending = await prisma.payment.count({ where: { status: "PENDING" } });
  const approved = await prisma.payment.count({ where: { status: "APPROVED" } });
  const rejected = await prisma.payment.count({ where: { status: "REJECTED" } });

  return (
    <section className="grid gap-4 md:grid-cols-3">
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-xs font-medium text-zinc-500">Pending</div>
        <div className="mt-1 text-2xl font-semibold text-zinc-900">{pending}</div>
      </div>
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-xs font-medium text-zinc-500">Approved</div>
        <div className="mt-1 text-2xl font-semibold text-zinc-900">{approved}</div>
      </div>
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-xs font-medium text-zinc-500">Rejected</div>
        <div className="mt-1 text-2xl font-semibold text-zinc-900">{rejected}</div>
      </div>
    </section>
  );
}

