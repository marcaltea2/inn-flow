import { cn } from "~/lib/utils";
import type { RouterOutputs } from "~/trpc/react";

type StatusHistory = RouterOutputs["reservation"]["getById"]["statusHistory"];

const dateFmt = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function StatusHistoryTimeline({ history }: { history: StatusHistory }) {
  if (history.length === 0) {
    return <p className="text-muted-foreground text-sm">No history yet.</p>;
  }

  return (
    <div className="space-y-0">
      {history.map((entry, i) => (
        <div key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
          {i !== history.length - 1 && (
            <div className="bg-border absolute top-2.5 left-1.25 h-full w-px" />
          )}
          <div className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", "bg-primary")} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">
              {entry.fromStatus ? `${entry.fromStatus.replace("_", " ")} → ` : ""}
              {entry.toStatus.replace("_", " ")}
            </p>
            {entry.reason && <p className="text-muted-foreground text-sm">{entry.reason}</p>}
            <p className="text-muted-foreground mt-0.5 text-xs">
              {dateFmt.format(new Date(entry.changedAt))}
              {entry.changedById ? "" : " · System"}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}