import { PaymentForm } from "@/app/student/payments/payment-form";
import { PaymentHistory } from "@/app/student/payments/payment-history";

export default function StudentPaymentsPage() {
  return (
    <div className="space-y-6">
      <PaymentForm />
      <PaymentHistory />
    </div>
  );
}

