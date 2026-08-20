import { Separator } from "~/components/ui/separator";
import { formatCurrency } from "~/lib/format-currency";
import type { RouterOutputs } from "~/trpc/react";

type Folio = RouterOutputs["reservation"]["getById"]["folio"];

export function FolioPanel({ folio }: { folio: Folio }) {
  if (!folio) {
    return <p className="text-muted-foreground text-sm">Folio not yet created.</p>;
  }

  const chargesTotal = folio.charges.reduce((sum, c) => sum + Number(c.amount), 0);
  const paymentsTotal = folio.payments
    .filter((p) => p.type === "PAYMENT")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const refundsTotal = folio.payments
    .filter((p) => p.type === "REFUND")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const balance = chargesTotal - paymentsTotal + refundsTotal;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <p className="text-muted-foreground text-xs font-medium uppercase">Charges</p>
        {folio.charges.length === 0 && <p className="text-muted-foreground text-sm">No charges yet.</p>}
        {folio.charges.map((charge) => (
          <div key={charge.id} className="flex justify-between text-sm">
            <span>{charge.description}</span>
            <span className={Number(charge.amount) < 0 ? "text-green-700" : ""}>
              {formatCurrency(Number(charge.amount))}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-1.5">
        <p className="text-muted-foreground text-xs font-medium uppercase">Payments</p>
        {folio.payments.length === 0 && <p className="text-muted-foreground text-sm">No payments yet.</p>}
        {folio.payments.map((payment) => (
          <div key={payment.id} className="flex justify-between text-sm">
            <span>{payment.method.replace("_", " ")}{payment.type === "REFUND" ? " (refund)" : ""}</span>
            <span>
              {payment.type === "REFUND" ? "-" : ""}
              {formatCurrency(Number(payment.amount))}
            </span>
          </div>
        ))}
      </div>

      <Separator />

      <div className="flex justify-between text-base font-semibold">
        <span>Balance {balance > 0 ? "Due" : "Settled"}</span>
        <span className={balance > 0 ? "text-destructive" : "text-green-700"}>
          {formatCurrency(Math.abs(balance))}
        </span>
      </div>
    </div>
  );
}