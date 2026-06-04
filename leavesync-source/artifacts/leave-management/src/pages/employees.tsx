import { useListEmployees } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { UserPlusIcon, SearchIcon, MailIcon, BriefcaseIcon, ShieldIcon } from "lucide-react";
import { useState } from "react";

export function Employees() {
  const { data: employees, isLoading } = useListEmployees();
  const [search, setSearch] = useState("");

  const filteredEmployees = employees?.filter(emp => 
    emp.name.toLowerCase().includes(search.toLowerCase()) || 
    emp.email.toLowerCase().includes(search.toLowerCase()) ||
    emp.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Directory</h1>
          <p className="text-muted-foreground mt-1">Company directory and team management.</p>
        </div>
        <Button className="gap-2" disabled>
          <UserPlusIcon className="h-4 w-4" />
          Add Employee
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center space-x-2 w-full max-w-sm">
            <SearchIcon className="h-4 w-4 text-muted-foreground shrink-0" />
            <Input 
              placeholder="Search employees..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0 border-t">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Employee</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees?.map((employee) => (
                  <TableRow key={employee.id} className="group">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium shrink-0">
                          {employee.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                          <Link href={`/employees/${employee.id}`} className="font-semibold hover:underline text-foreground">
                            {employee.name}
                          </Link>
                          <div className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                            <MailIcon className="h-3 w-3" />
                            {employee.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm">
                        <BriefcaseIcon className="h-4 w-4 text-muted-foreground" />
                        <span>{employee.department}</span>
                        {employee.position && <span className="text-muted-foreground ml-1">- {employee.position}</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={employee.role === 'admin' ? 'default' : employee.role === 'manager' ? 'secondary' : 'outline'} className="capitalize">
                        {employee.role === 'admin' && <ShieldIcon className="h-3 w-3 mr-1" />}
                        {employee.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/employees/${employee.id}`}>
                        <Button variant="ghost" size="sm">View Profile</Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredEmployees?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No employees found matching your search.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
