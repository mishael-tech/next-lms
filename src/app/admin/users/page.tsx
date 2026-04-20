import { requireRole } from "@/server/auth/require";
import { prisma } from "@/server/db";
import Link from "next/link";
import { toggleUserActiveAction } from "@/app/admin/users/server-actions";

export default async function AdminUsersPage() {
  await requireRole("ADMIN");
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, email: true, role: true, isActive: true, createdAt: true },
  });

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Users</h2>
          <p className="mt-1 text-sm text-zinc-600">Manage students, staff, cashiers, and admins.</p>
        </div>
        <Link className="h-9 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800" href="/admin/users/new">
          New user
        </Link>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b text-xs text-zinc-600">
            <tr>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Created</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="py-3 pr-4">{u.email}</td>
                <td className="py-3 pr-4">{u.role}</td>
                <td className="py-3 pr-4">{u.isActive ? "ACTIVE" : "DISABLED"}</td>
                <td className="py-3 pr-4 text-xs text-zinc-600">{new Date(u.createdAt).toLocaleString()}</td>
                <td className="py-3 pr-4">
                  <form action={toggleUserActiveAction.bind(null, u.id)}>
                    <button className="h-9 rounded-lg border px-3 text-sm hover:bg-zinc-50">
                      {u.isActive ? "Disable" : "Enable"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {!users.length ? (
              <tr>
                <td className="py-4 text-zinc-600" colSpan={5}>
                  No users.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

