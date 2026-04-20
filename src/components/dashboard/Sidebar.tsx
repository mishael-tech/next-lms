import Link from "next/link";

export type NavItem = { href: string; label: string };

export function Sidebar({ title, items }: { title: string; items: NavItem[] }) {
  return (
    <aside className="hidden w-64 shrink-0 border-r bg-white md:block">
      <div className="p-5">
        <div className="text-sm font-semibold tracking-tight text-zinc-900">{title}</div>
      </div>
      <nav className="px-3 pb-6">
        <ul className="flex flex-col gap-1">
          {items.map((it) => (
            <li key={it.href}>
              <Link
                href={it.href}
                className="block rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
              >
                {it.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

