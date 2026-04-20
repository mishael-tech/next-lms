"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerStudentAction, type AuthActionState } from "@/app/(auth)/actions";

export default function RegisterPage() {
  const [state, action, pending] = useActionState<AuthActionState, FormData>(registerStudentAction, {});

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Student registration</h1>
        <p className="mt-1 text-sm text-zinc-600">Create your student portal account.</p>
      </div>

      <form action={action} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">First name</span>
            <input name="firstName" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Last name</span>
            <input name="lastName" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Admission number</span>
          <input name="admissionNo" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Email</span>
          <input name="email" type="email" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Password</span>
          <input name="password" type="password" required className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10" />
        </label>

        {state.error ? <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{state.error}</div> : null}

        <button disabled={pending} className="h-11 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 disabled:opacity-60">
          {pending ? "Creating…" : "Create account"}
        </button>
      </form>

      <p className="text-sm text-zinc-600">
        Already have an account?{" "}
        <Link className="font-medium text-zinc-900 underline underline-offset-4" href="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}

