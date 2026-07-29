import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import { hasPermission } from "~/server/api/rbac";
import { RatePlanTable } from "./_components/rate-plans-table";

export default async function RatePlansPage() {
  const session = await auth();

  if (!session?.user || !hasPermission(session.user.role, "ratePlan", "view")) {
    redirect("/");
  }

  const canManage = hasPermission(session.user.role, "ratePlan", "manage");

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Rate Plans</h1>  
          <p className="text-muted-foreground text-sm">
             Manage room rates, pricing, and booking rules for your room types.
          </p>
        </div>
      </div>

      <RatePlanTable canManage={canManage} />
    </div>
  );
}
