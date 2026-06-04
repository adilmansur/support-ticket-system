import { useListLeaveTypes } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PlusIcon, Settings2Icon } from "lucide-react";

export function LeaveTypes() {
  const { data: leaveTypes, isLoading } = useListLeaveTypes();

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Leave Types</h1>
          <p className="text-muted-foreground mt-1">Configure leave policies and default allocations.</p>
        </div>
        <Button className="gap-2" disabled>
          <PlusIcon className="h-4 w-4" />
          Add Leave Type
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Active Policies</CardTitle>
          <CardDescription>System-wide leave categories available to employees.</CardDescription>
        </CardHeader>
        <CardContent className="p-0 border-t">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-[250px]">Leave Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-[150px]">Default Days/Year</TableHead>
                  <TableHead className="text-right w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaveTypes?.map((type) => (
                  <TableRow key={type.id} className="group">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-4 h-4 rounded-full shrink-0 shadow-sm" 
                          style={{ backgroundColor: type.color }}
                        />
                        <span className="font-semibold">{type.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {type.description || "No description provided."}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="font-mono text-sm px-2.5 py-0.5">
                        {type.defaultDays} days
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                        <Settings2Icon className="h-4 w-4" />
                        <span className="sr-only">Edit {type.name}</span>
                      </Button>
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
