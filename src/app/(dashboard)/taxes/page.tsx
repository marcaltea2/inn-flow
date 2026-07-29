import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import { hasPermission } from "~/server/api/rbac";
import { TaxesTable } from "./_components/taxes-table";

export default async function TaxesPage() {
  const session = await auth();

  if (!session?.user || !hasPermission(session.user.role, "tax", "manage")) {
    redirect("/");
  }

  const canManage = hasPermission(session.user.role, "tax", "manage");

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Taxes</h1>
          <p className="text-muted-foreground text-sm">
            Manage taxes and service charges that are automatically calculated
            and applied to eligible reservations.
          </p>
        </div>
      </div>

      <TaxesTable canManage={canManage} />
    </div>
  );
}
