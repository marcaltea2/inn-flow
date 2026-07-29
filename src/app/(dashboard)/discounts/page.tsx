import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import { hasPermission } from "~/server/api/rbac";
import { DiscountsTable } from "./_components/discounts-table-dialog";

export default async function DiscountsPage() {
  const session = await auth();

  if (!session?.user || !hasPermission(session.user.role, "discount", "view")) {
    redirect("/");
  }

  const canManage = hasPermission(session.user.role, "discount", "manage");

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Discounts</h1>
          <p className="text-muted-foreground text-sm">
            Create and manage discounts that can be applied to eligible
            reservations during the booking process.
          </p>
        </div>
      </div>

      <DiscountsTable canManage={canManage} />
    </div>
  );
}
