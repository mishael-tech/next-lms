import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";

export default async function StaffOverviewPage() {
  const session = await requireRole("STAFF");
  const staff = await prisma.staffProfile.findUnique({
    where: { userId: session.userId },
    select: { firstName: true, lastName: true, staffNo: true },
  });

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="text-sm text-zinc-600">Welcome</div>
      <div className="mt-1 text-xl font-semibold tracking-tight text-zinc-900">
        {staff ? `${staff.firstName} ${staff.lastName}` : "Staff"}{" "}
        {staff ? <span className="text-sm font-medium text-zinc-500">({staff.staffNo})</span> : null}
      </div>
      <p className="mt-2 text-sm text-zinc-600">
        Use the sidebar to create assessments, upload materials, and manage the gradebook.
      </p>
    </section>
  );
}

