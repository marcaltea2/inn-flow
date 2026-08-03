import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import { hasPermission } from "~/server/api/rbac";
import { ReservationTable } from "./_components/reservations-table";

export default async function ReservationsPage() {
  const session = await auth();

  if (!session?.user || !hasPermission(session.user.role, "reservation", "view")) {
    redirect("/");
  }

  const canManage = hasPermission(session.user.role, "reservation", "manage");

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reservations</h1>
        <p className="text-muted-foreground text-sm">
          Front desk overview — arrivals, stays, and departures.
        </p>
      </div>
      <ReservationTable canManage={canManage} />
    </div>
  );
}