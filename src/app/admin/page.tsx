import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";

export default async function AdminOverviewPage() {
  await requireRole("ADMIN");
  const users = await prisma.user.count();
  const students = await prisma.studentProfile.count();
  const staff = await prisma.staffProfile.count();
  const paymentsPending = await prisma.payment.count({ where: { status: "PENDING" } });

  return (
    <section className="grid gap-4 md:grid-cols-4">
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-xs font-medium text-zinc-500">Users</div>
        <div className="mt-1 text-2xl font-semibold text-zinc-900">{users}</div>
      </div>
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-xs font-medium text-zinc-500">Students</div>
        <div className="mt-1 text-2xl font-semibold text-zinc-900">{students}</div>
      </div>
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-xs font-medium text-zinc-500">Staff</div>
        <div className="mt-1 text-2xl font-semibold text-zinc-900">{staff}</div>
      </div>
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-xs font-medium text-zinc-500">Pending payments</div>
        <div className="mt-1 text-2xl font-semibold text-zinc-900">{paymentsPending}</div>
      </div>
    </section>
  );
}

