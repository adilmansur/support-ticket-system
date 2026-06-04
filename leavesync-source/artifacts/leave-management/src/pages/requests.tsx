import { 
  useListLeaveRequests, 
  useApproveLeaveRequest, 
  useRejectLeaveRequest,
  useListEmployees,
  LeaveRequestStatus
} from "@workspace/api-client-react";
import { useState } from "react";
import { format } from "date-fns";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LeaveStatusBadge } from "@/components/leave-status-badge";
import { formatDate } from "@/lib/date-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { MoreHorizontalIcon, CheckIcon, XIcon, UserCircleIcon, CalendarIcon, EyeIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Requests() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [employeeFilter, setEmployeeFilter] = useState<string>("all");
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const params: any = {};
  if (statusFilter !== "all") params.status = statusFilter;
  if (employeeFilter !== "all") params.employeeId = parseInt(employeeFilter, 10);
  
  const { data: requests, isLoading } = useListLeaveRequests({ query: { queryKey: ["requests", statusFilter, employeeFilter] } });
  const { data: employees } = useListEmployees();
  
  const approveRequest = useApproveLeaveRequest();
  const rejectRequest = useRejectLeaveRequest();

  const handleApprove = (id: number) => {
    approveRequest.mutate({ id, data: { reviewedBy: 1, reviewNote: "Approved" } }, {
      onSuccess: () => {
        toast({ title: "Request approved" });
        queryClient.invalidateQueries({ queryKey: ["requests"] });
      }
    });
  };

  const handleReject = (id: number) => {
    rejectRequest.mutate({ id, data: { reviewedBy: 1, reviewNote: "Rejected" } }, {
      onSuccess: () => {
        toast({ title: "Request rejected", variant: "destructive" });
        queryClient.invalidateQueries({ queryKey: ["requests"] });
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">All Requests</h1>
          <p className="text-muted-foreground mt-1">Manage and track all employee leave applications.</p>
        </div>
        <Link href="/apply">
          <Button>Submit Request</Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-center w-full">
            <CardTitle className="text-lg">Filter Requests</CardTitle>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All Employees" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Employees</SelectItem>
                  {employees?.map(emp => (
                    <SelectItem key={emp.id} value={emp.id.toString()}>{emp.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value={LeaveRequestStatus.pending}>Pending</SelectItem>
                  <SelectItem value={LeaveRequestStatus.approved}>Approved</SelectItem>
                  <SelectItem value={LeaveRequestStatus.rejected}>Rejected</SelectItem>
                  <SelectItem value={LeaveRequestStatus.cancelled}>Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 border-t">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : requests?.length === 0 ? (
            <div className="text-center py-16">
              <CalendarIcon className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="text-lg font-medium">No requests found</h3>
              <p className="text-muted-foreground mt-1">No leave requests match your current filters.</p>
              {(statusFilter !== "all" || employeeFilter !== "all") && (
                <Button 
                  variant="link" 
                  onClick={() => { setStatusFilter("all"); setEmployeeFilter("all"); }}
                  className="mt-2"
                >
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Employee</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests?.map((request) => (
                  <TableRow key={request.id} className="group">
                    <TableCell>
                      <Link href={`/employees/${request.employeeId}`} className="font-medium hover:underline text-foreground flex items-center gap-2">
                        <UserCircleIcon className="w-4 h-4 text-muted-foreground" />
                        {request.employeeName}
                      </Link>
                      <div className="text-xs text-muted-foreground mt-0.5 ml-6">Requested {formatDate(request.createdAt)}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" style={request.leaveTypeColor ? { borderColor: request.leaveTypeColor, color: request.leaveTypeColor } : {}}>
                        {request.leaveTypeName}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {formatDate(request.startDate)} <span className="text-muted-foreground px-1">→</span> {formatDate(request.endDate)}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{request.totalDays}</TableCell>
                    <TableCell>
                      <LeaveStatusBadge status={request.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {request.status === LeaveRequestStatus.pending ? (
                        <div className="flex items-center justify-end gap-2">
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-100 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                            onClick={() => handleApprove(request.id)}
                            disabled={approveRequest.isPending || rejectRequest.isPending}
                            title="Approve"
                          >
                            <CheckIcon className="h-4 w-4" />
                            <span className="sr-only">Approve</span>
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleReject(request.id)}
                            disabled={approveRequest.isPending || rejectRequest.isPending}
                            title="Reject"
                          >
                            <XIcon className="h-4 w-4" />
                            <span className="sr-only">Reject</span>
                          </Button>
                        </div>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontalIcon className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem asChild>
                              <Link href={`/employees/${request.employeeId}`} className="cursor-pointer w-full flex items-center">
                                <EyeIcon className="mr-2 h-4 w-4" />
                                View Employee
                              </Link>
                            </DropdownMenuItem>
                            {request.status !== LeaveRequestStatus.cancelled && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-muted-foreground" disabled>
                                  Update Status (Coming Soon)
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
