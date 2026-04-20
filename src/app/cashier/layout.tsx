import { Sidebar } from "@/components/dashboard/Sidebar";
import { Topbar } from "@/components/dashboard/Topbar";

export default function CashierLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-zinc-50">
      <Sidebar
        title="Cashier"
        items={[
          { href: "/cashier", label: "Overview" },
          { href: "/cashier/payments", label: "Payments" },
          { href: "/cashier/reports", label: "Reports" },
        ]}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar heading="Cashier dashboard" />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

