import { Sidebar } from "@/components/dashboard/Sidebar";
import { Topbar } from "@/components/dashboard/Topbar";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-zinc-50">
      <Sidebar
        title="Student"
        items={[
          { href: "/student", label: "Overview" },
          { href: "/student/payments", label: "Payments" },
          { href: "/student/results", label: "Results" },
          { href: "/student/assignments", label: "Assignments" },
          { href: "/student/materials", label: "Materials" },
          { href: "/student/exams", label: "Exams" },
        ]}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar heading="Student dashboard" />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

