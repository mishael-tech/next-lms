import { logoutAction } from "@/app/(auth)/actions";

export function Topbar({ heading, subheading }: { heading: string; subheading?: string }) {
  return (
    <header className="flex items-center justify-between gap-4 border-b bg-white px-4 py-4 md:px-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-zinc-900">{heading}</h1>
        {subheading ? <p className="mt-0.5 text-sm text-zinc-600">{subheading}</p> : null}
      </div>
      <form action={logoutAction}>
        <button className="h-9 rounded-lg border px-3 text-sm font-medium text-zinc-900 hover:bg-zinc-50">
          Sign out
        </button>
      </form>
    </header>
  );
}

