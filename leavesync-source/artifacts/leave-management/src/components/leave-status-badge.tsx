import { Badge } from "@/components/ui/badge";
import { LeaveRequestStatus } from "@workspace/api-client-react";

export function LeaveStatusBadge({ status }: { status: LeaveRequestStatus | string }) {
  let variant: "default" | "secondary" | "destructive" | "outline" = "outline";
  let className = "";

  switch (status.toLowerCase()) {
    case LeaveRequestStatus.approved:
      variant = "default";
      className = "bg-emerald-500 hover:bg-emerald-600 text-white border-transparent";
      break;
    case LeaveRequestStatus.pending:
      variant = "secondary";
      className = "bg-amber-100 text-amber-800 hover:bg-amber-200 border-transparent dark:bg-amber-900/30 dark:text-amber-300";
      break;
    case LeaveRequestStatus.rejected:
      variant = "destructive";
      break;
    case LeaveRequestStatus.cancelled:
      variant = "outline";
      className = "text-muted-foreground";
      break;
  }

  return (
    <Badge variant={variant} className={`capitalize ${className}`}>
      {status}
    </Badge>
  );
}
