import { Sidebar } from "@/components/dashboard/Sidebar";
import { Topbar } from "@/components/dashboard/Topbar";

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-zinc-50">
      <Sidebar
        title="Staff"
        items={[
          { href: "/staff", label: "Overview" },
          { href: "/staff/assessments", label: "Assessments" },
          { href: "/staff/gradebook", label: "Gradebook" },
          { href: "/staff/materials", label: "Materials" },
        ]}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar heading="Staff dashboard" />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

