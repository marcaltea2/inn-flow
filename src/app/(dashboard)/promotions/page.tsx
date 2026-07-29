import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import { hasPermission } from "~/server/api/rbac";
import { PromotionTable } from "./_components/promotions-table";

export default async function PromotionsPage() {
  const session = await auth();

  if (
    !session?.user ||
    !hasPermission(session.user.role, "promotion", "view")
  ) {
    redirect("/");
  }

  const canManage = hasPermission(session.user.role, "promotion", "manage");

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Promotions</h1>
          <p className="text-muted-foreground text-sm">
            Manage promotional campaigns, booking windows, stay periods, and
            discounts applied to qualifying reservations.
          </p>
        </div>
      </div>

      <PromotionTable canManage={canManage} />
    </div>
  );
}
