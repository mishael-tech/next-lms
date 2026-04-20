"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthActionState } from "@/app/(auth)/actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<AuthActionState, FormData>(loginAction, {});

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 text-sm text-zinc-600">Access your school portal.</p>
      </div>

      <form action={action} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Email</span>
          <input
            name="email"
            type="email"
            required
            className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Password</span>
          <input
            name="password"
            type="password"
            required
            className="h-11 rounded-lg border px-3 outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </label>

        {state.error ? <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{state.error}</div> : null}

        <button
          disabled={pending}
          className="h-11 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="text-sm text-zinc-600">
        New student?{" "}
        <Link className="font-medium text-zinc-900 underline underline-offset-4" href="/register">
          Create an account
        </Link>
      </p>
    </div>
  );
}

