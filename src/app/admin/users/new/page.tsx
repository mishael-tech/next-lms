"use client";

import { useActionState, useMemo, useState } from "react";
import { createUserAction, type CreateUserState } from "@/app/admin/users/server-actions";

export default function NewUserPage() {
  const [state, action, pending] = useActionState<CreateUserState, FormData>(createUserAction, {});
  const [role, setRole] = useState<"STUDENT" | "STAFF" | "CASHIER" | "ADMIN">("STUDENT");

  const needsProfile = useMemo(() => role === "STUDENT" || role === "STAFF", [role]);

  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">New user</h2>
      <p className="mt-1 text-sm text-zinc-600">Create a user and (if needed) their profile.</p>

      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-sm font-medium">Email</span>
          <input name="email" type="email" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Role</span>
          <select
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as "STUDENT" | "STAFF" | "CASHIER" | "ADMIN")}
            className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10"
          >
            <option value="STUDENT">STUDENT</option>
            <option value="STAFF">STAFF</option>
            <option value="CASHIER">CASHIER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Password</span>
          <input name="password" type="password" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        {needsProfile ? (
          <>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">First name</span>
              <input name="firstName" className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">Last name</span>
              <input name="lastName" className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
            </label>
          </>
        ) : null}

        {role === "STUDENT" ? (
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-sm font-medium">Admission No</span>
            <input name="admissionNo" className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
          </label>
        ) : null}

        {role === "STAFF" ? (
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-sm font-medium">Staff No</span>
            <input name="staffNo" className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
          </label>
        ) : null}

        {state.error ? <div className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{state.error}</div> : null}

        <div className="sm:col-span-2">
          <button disabled={pending} className="h-11 rounded-lg bg-zinc-900 px-4 text-white hover:bg-zinc-800 disabled:opacity-60">
            {pending ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
    </section>
  );
}

