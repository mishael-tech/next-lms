import { Sidebar } from "@/components/dashboard/Sidebar";
import { Topbar } from "@/components/dashboard/Topbar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-zinc-50">
      <Sidebar
        title="Admin"
        items={[
          { href: "/admin", label: "Overview" },
          { href: "/admin/users", label: "Users" },
          { href: "/admin/classes", label: "Classes" },
          { href: "/admin/subjects", label: "Subjects" },
          { href: "/admin/assignments", label: "Teacher assignments" },
          { href: "/admin/sessions", label: "Sessions/Terms" },
          { href: "/admin/analytics", label: "Analytics" },
          { href: "/admin/audit-logs", label: "Audit logs" },
        ]}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar heading="Admin dashboard" />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

