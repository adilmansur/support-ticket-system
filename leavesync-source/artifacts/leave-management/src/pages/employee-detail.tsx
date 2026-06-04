import { useParams, Link } from "wouter";
import { 
  useGetEmployee, 
  getGetEmployeeQueryKey,
  useGetEmployeeBalances,
  useListLeaveRequests,
  LeaveRequestStatus
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { LeaveStatusBadge } from "@/components/leave-status-badge";
import { formatDate } from "@/lib/date-utils";
import { 
  MailIcon, 
  BriefcaseIcon, 
  BuildingIcon, 
  UserCircleIcon, 
  ArrowLeftIcon,
  ShieldIcon,
  CalendarIcon
} from "lucide-react";

export function EmployeeDetail() {
  const { id } = useParams<{ id: string }>();
  const employeeId = parseInt(id || "0", 10);
  
  const { data: employee, isLoading: loadingEmployee } = useGetEmployee(employeeId, { 
    query: { enabled: !!employeeId, queryKey: getGetEmployeeQueryKey(employeeId) } 
  });
  
  const { data: balances, isLoading: loadingBalances } = useGetEmployeeBalances(employeeId, {
    query: { enabled: !!employeeId }
  });
  
  const { data: requests, isLoading: loadingRequests } = useListLeaveRequests({
    query: { queryKey: ["requests", "all", employeeId.toString()] }
  });

  // Filter requests for this specific employee
  const employeeRequests = requests?.filter(r => r.employeeId === employeeId);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4">
        <Link href="/employees">
          <Button variant="outline" size="icon" className="h-9 w-9">
            <ArrowLeftIcon className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Employee Profile</h1>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Profile Details */}
        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            {loadingEmployee ? (
              <div className="space-y-4">
                <div className="flex justify-center"><Skeleton className="h-24 w-24 rounded-full" /></div>
                <Skeleton className="h-8 w-3/4 mx-auto" />
                <Skeleton className="h-4 w-1/2 mx-auto" />
                <div className="pt-4 space-y-3">
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold mb-4 shadow-sm border border-primary/20">
                  {employee?.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                </div>
                <h2 className="text-xl font-bold text-center">{employee?.name}</h2>
                <Badge variant={employee?.role === 'admin' ? 'default' : employee?.role === 'manager' ? 'secondary' : 'outline'} className="mt-2 capitalize">
                  {employee?.role === 'admin' && <ShieldIcon className="h-3 w-3 mr-1" />}
                  {employee?.role}
                </Badge>
                
                <div className="w-full mt-8 space-y-4 border-t pt-6">
                  <div className="flex items-center gap-3 text-sm">
                    <MailIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium text-foreground">{employee?.email}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <BuildingIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground w-20">Department</span>
                    <span className="font-medium text-foreground">{employee?.department}</span>
                  </div>
                  {employee?.position && (
                    <div className="flex items-center gap-3 text-sm">
                      <BriefcaseIcon className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground w-20">Position</span>
                      <span className="font-medium text-foreground">{employee?.position}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-sm">
                    <UserCircleIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground w-20">Joined</span>
                    <span className="font-medium text-foreground">{formatDate(employee?.createdAt)}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          {/* Leave Balances */}
          <Card>
            <CardHeader className="pb-4 border-b">
              <CardTitle>Leave Balances</CardTitle>
              <CardDescription>Current year allocation and usage</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {loadingBalances ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24 w-full" />)}
                </div>
              ) : balances?.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">No leave balances found.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {balances?.map((balance) => {
                    const percentage = (balance.usedDays / balance.totalDays) * 100;
                    
                    return (
                      <div key={balance.id} className="p-4 border rounded-xl bg-card hover:bg-muted/30 transition-colors shadow-sm">
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="font-semibold text-base flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: balance.leaveTypeColor || '#cbd5e1' }} />
                            {balance.leaveTypeName}
                          </h4>
                          <span className="text-2xl font-bold">{balance.remainingDays}<span className="text-sm font-normal text-muted-foreground ml-1">left</span></span>
                        </div>
                        <Progress value={percentage} className="h-2 mb-2" />
                        <div className="flex justify-between text-xs text-muted-foreground font-medium">
                          <span>{balance.usedDays} used</span>
                          <span>{balance.totalDays} total</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Request History */}
          <Card>
            <CardHeader className="pb-4 border-b">
              <CardTitle>Request History</CardTitle>
              <CardDescription>Past and upcoming leave requests</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {loadingRequests ? (
                <div className="p-6 space-y-4">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : employeeRequests?.length === 0 ? (
                <div className="text-center py-10">
                  <CalendarIcon className="h-10 w-10 text-muted-foreground/50 mx-auto mb-3" />
                  <p className="text-muted-foreground">No request history.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead>Dates</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Days</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {employeeRequests?.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell>
                          <div className="font-medium text-sm">
                            {formatDate(request.startDate)} <span className="text-muted-foreground px-1">-</span> {formatDate(request.endDate)}
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">Applied {formatDate(request.createdAt)}</div>
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: request.leaveTypeColor || '#cbd5e1' }} />
                            {request.leaveTypeName}
                          </span>
                        </TableCell>
                        <TableCell className="font-medium">{request.totalDays}</TableCell>
                        <TableCell>
                          <LeaveStatusBadge status={request.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
