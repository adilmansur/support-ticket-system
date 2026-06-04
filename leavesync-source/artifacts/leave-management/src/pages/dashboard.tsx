import { Link } from "wouter";
import {
  useGetDashboardSummary,
  getGetDashboardSummaryQueryKey,
  useGetPendingRequests,
  getGetPendingRequestsQueryKey,
  useGetUpcomingLeaves,
  getGetUpcomingLeavesQueryKey,
  useApproveLeaveRequest,
  useRejectLeaveRequest,
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UsersIcon, ClockIcon, CheckCircle2Icon, XCircleIcon, CalendarOffIcon } from "lucide-react";
import { LeaveStatusBadge } from "@/components/leave-status-badge";
import { formatDate } from "@/lib/date-utils";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: pendingRequests, isLoading: loadingPending } = useGetPendingRequests();
  const { data: upcomingLeaves, isLoading: loadingUpcoming } = useGetUpcomingLeaves();
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const approveRequest = useApproveLeaveRequest();
  const rejectRequest = useRejectLeaveRequest();

  const handleApprove = (id: number) => {
    approveRequest.mutate({ id, data: { reviewedBy: 1, reviewNote: "Approved via dashboard" } }, {
      onSuccess: () => {
        toast({ title: "Request approved" });
        queryClient.invalidateQueries({ queryKey: getGetPendingRequestsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetUpcomingLeavesQueryKey() });
      }
    });
  };

  const handleReject = (id: number) => {
    rejectRequest.mutate({ id, data: { reviewedBy: 1, reviewNote: "Rejected via dashboard" } }, {
      onSuccess: () => {
        toast({ title: "Request rejected", variant: "destructive" });
        queryClient.invalidateQueries({ queryKey: getGetPendingRequestsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of company leave balances and requests.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingSummary ? <Skeleton className="h-8 w-16" /> : (
              <div className="text-2xl font-bold">{summary?.totalEmployees || 0}</div>
            )}
          </CardContent>
        </Card>
        
        <Card className="bg-amber-50/50 border-amber-200 dark:bg-amber-900/10 dark:border-amber-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-amber-900 dark:text-amber-100">Pending Review</CardTitle>
            <ClockIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </CardHeader>
          <CardContent>
            {loadingSummary ? <Skeleton className="h-8 w-16 bg-amber-200" /> : (
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{summary?.pendingRequests || 0}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved This Month</CardTitle>
            <CheckCircle2Icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingSummary ? <Skeleton className="h-8 w-16" /> : (
              <div className="text-2xl font-bold">{summary?.approvedThisMonth || 0}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejected This Month</CardTitle>
            <XCircleIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingSummary ? <Skeleton className="h-8 w-16" /> : (
              <div className="text-2xl font-bold">{summary?.rejectedThisMonth || 0}</div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-primary">On Leave Today</CardTitle>
            <CalendarOffIcon className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {loadingSummary ? <Skeleton className="h-8 w-16 bg-primary/20" /> : (
              <div className="text-2xl font-bold text-primary">{summary?.onLeaveToday || 0}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Pending Requests */}
        <Card className="col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Action Required</CardTitle>
                <CardDescription>Pending requests awaiting approval</CardDescription>
              </div>
              <Link href="/requests">
                <Button variant="outline" size="sm">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {loadingPending ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
              </div>
            ) : pendingRequests?.length === 0 ? (
              <div className="text-center py-10 border-2 border-dashed rounded-lg">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                  <CheckCircle2Icon className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium">All caught up!</h3>
                <p className="text-sm text-muted-foreground">No pending requests to review.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingRequests?.map(request => (
                  <div key={request.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Link href={`/employees/${request.employeeId}`} className="font-semibold text-foreground hover:underline truncate">
                          {request.employeeName}
                        </Link>
                        <Badge variant="outline" style={request.leaveTypeColor ? { borderColor: request.leaveTypeColor, color: request.leaveTypeColor } : {}}>
                          {request.leaveTypeName}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center gap-2">
                        <span>{formatDate(request.startDate)} - {formatDate(request.endDate)}</span>
                        <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-muted">
                          {request.totalDays} day{request.totalDays !== 1 ? 's' : ''}
                        </span>
                      </div>
                      {request.reason && (
                        <p className="text-sm mt-2 text-muted-foreground truncate" title={request.reason}>
                          "{request.reason}"
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => handleReject(request.id)}
                        disabled={approveRequest.isPending || rejectRequest.isPending}
                      >
                        Reject
                      </Button>
                      <Button 
                        size="sm" 
                        className="bg-emerald-500 hover:bg-emerald-600 text-white"
                        onClick={() => handleApprove(request.id)}
                        disabled={approveRequest.isPending || rejectRequest.isPending}
                      >
                        Approve
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Leaves */}
        <Card className="col-span-1 flex flex-col">
          <CardHeader>
            <CardTitle>Upcoming Leaves</CardTitle>
            <CardDescription>Approved time off in the next 30 days</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col min-h-0">
            {loadingUpcoming ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : upcomingLeaves?.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10 border-2 border-dashed rounded-lg">
                <CalendarOffIcon className="h-10 w-10 text-muted-foreground mb-4 opacity-50" />
                <p className="text-muted-foreground">No upcoming leaves scheduled.</p>
              </div>
            ) : (
              <div className="space-y-4 overflow-y-auto pr-2">
                {upcomingLeaves?.map(leave => {
                  const isToday = new Date(leave.startDate) <= new Date() && new Date(leave.endDate) >= new Date();
                  
                  return (
                    <div key={leave.id} className={`flex items-center gap-4 p-3 border rounded-lg ${isToday ? 'border-primary/50 bg-primary/5' : ''}`}>
                      <div 
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0 shadow-sm"
                        style={{ backgroundColor: leave.leaveTypeColor || '#cbd5e1' }}
                      >
                        {leave.leaveTypeName?.charAt(0) || 'L'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{leave.employeeName}</p>
                        <p className="text-xs text-muted-foreground">{leave.leaveTypeName}</p>
                      </div>
                      <div className="text-right shrink-0">
                        {isToday ? (
                          <Badge variant="default" className="bg-primary hover:bg-primary text-xs">On Leave Today</Badge>
                        ) : (
                          <div className="text-sm font-medium">{formatDate(leave.startDate)}</div>
                        )}
                        <div className="text-xs text-muted-foreground">
                          {leave.totalDays} day{leave.totalDays !== 1 ? 's' : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
