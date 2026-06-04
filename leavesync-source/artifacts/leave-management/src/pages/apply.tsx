import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format, differenceInBusinessDays, addDays, parseISO } from "date-fns";
import { CalendarIcon, Loader2Icon } from "lucide-react";
import { 
  useListEmployees, 
  useListLeaveTypes, 
  useCreateLeaveRequest,
  useGetEmployeeBalances
} from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const formSchema = z.object({
  employeeId: z.string().min(1, "Please select an employee"),
  leaveTypeId: z.string().min(1, "Please select a leave type"),
  dateRange: z.object({
    from: z.date({
      required_error: "Start date is required",
    }),
    to: z.date({
      required_error: "End date is required",
    }).optional(),
  }).refine((data) => data.from, {
    message: "Date range is required",
  }),
  reason: z.string().optional(),
});

export function Apply() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const { data: employees, isLoading: loadingEmployees } = useListEmployees();
  const { data: leaveTypes, isLoading: loadingTypes } = useListLeaveTypes();
  const createRequest = useCreateLeaveRequest();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      employeeId: "",
      leaveTypeId: "",
      reason: "",
    },
  });

  const selectedEmployeeId = form.watch("employeeId");
  const selectedLeaveTypeId = form.watch("leaveTypeId");
  const dateRange = form.watch("dateRange");

  // Fetch balances when an employee is selected
  const { data: balances, isLoading: loadingBalances } = useGetEmployeeBalances(
    parseInt(selectedEmployeeId, 10), 
    { query: { enabled: !!selectedEmployeeId } }
  );

  // Calculate required days (excluding weekends)
  const totalDays = useMemo(() => {
    if (!dateRange?.from) return 0;
    if (!dateRange?.to) return 1; // Just one day
    
    // Using business days (M-F). Real app might need public holiday calendar
    // differenceInBusinessDays doesn't include the start date if it's the same, so add 1
    return differenceInBusinessDays(addDays(dateRange.to, 1), dateRange.from);
  }, [dateRange]);

  // Find remaining balance for the selected type
  const selectedBalance = useMemo(() => {
    if (!balances || !selectedLeaveTypeId) return null;
    return balances.find(b => b.leaveTypeId.toString() === selectedLeaveTypeId);
  }, [balances, selectedLeaveTypeId]);

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (!values.dateRange.from) return;
    
    // Use 'to' date if provided, otherwise it's a 1-day leave so 'from' is also the end date
    const endDate = values.dateRange.to || values.dateRange.from;
    
    createRequest.mutate({
      data: {
        employeeId: parseInt(values.employeeId, 10),
        leaveTypeId: parseInt(values.leaveTypeId, 10),
        startDate: format(values.dateRange.from, "yyyy-MM-dd"),
        endDate: format(endDate, "yyyy-MM-dd"),
        totalDays,
        reason: values.reason || undefined
      }
    }, {
      onSuccess: () => {
        toast({ title: "Leave request submitted successfully" });
        setLocation("/requests");
      },
      onError: (error: any) => {
        toast({ 
          title: "Failed to submit request", 
          description: error.message || "An error occurred",
          variant: "destructive" 
        });
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Apply for Leave</h1>
        <p className="text-muted-foreground mt-1">Submit a new time off request for approval.</p>
      </div>

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader className="border-b bg-muted/20 pb-4">
              <CardTitle>Request Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="employeeId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Employee</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                        disabled={loadingEmployees}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={loadingEmployees ? "Loading..." : "Select employee"} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {employees?.map((emp) => (
                            <SelectItem key={emp.id} value={emp.id.toString()}>
                              {emp.name} ({emp.department})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="leaveTypeId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Leave Type</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                        disabled={loadingTypes || !selectedEmployeeId}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={loadingTypes ? "Loading..." : "Select leave type"} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {leaveTypes?.map((type) => (
                            <SelectItem key={type.id} value={type.id.toString()}>
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: type.color }} />
                                {type.name}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      {selectedBalance && (
                        <FormDescription className="flex items-center justify-between font-medium">
                          <span>Available balance:</span>
                          <span className={cn(selectedBalance.remainingDays < totalDays ? "text-destructive" : "text-emerald-600")}>
                            {selectedBalance.remainingDays} days
                          </span>
                        </FormDescription>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="dateRange"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Dates</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="date"
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !field.value?.from && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {field.value?.from ? (
                            field.value.to ? (
                              <>
                                {format(field.value.from, "LLL dd, y")} -{" "}
                                {format(field.value.to, "LLL dd, y")}
                              </>
                            ) : (
                              format(field.value.from, "LLL dd, y")
                            )
                          ) : (
                            <span>Select date range</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          initialFocus
                          mode="range"
                          defaultMonth={field.value?.from}
                          selected={field.value}
                          onSelect={field.onChange}
                          numberOfMonths={2}
                          disabled={(date) => {
                            // Can't select past dates or weekends (optional constraint, simple implementation here)
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            return date < today;
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                    {totalDays > 0 && (
                      <div className="text-sm font-medium bg-muted/50 p-2 rounded flex justify-between items-center mt-2 border">
                        <span className="text-muted-foreground">Duration to deduct:</span>
                        <span className="text-foreground">{totalDays} working day{totalDays > 1 ? 's' : ''}</span>
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Provide details about your leave request..." 
                        className="resize-none" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="flex justify-end gap-2 border-t pt-6 bg-muted/5">
              <Button type="button" variant="outline" onClick={() => setLocation("/requests")}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createRequest.isPending || (selectedBalance ? selectedBalance.remainingDays < totalDays : false)}
                className="min-w-[120px]"
              >
                {createRequest.isPending ? <Loader2Icon className="h-4 w-4 animate-spin" /> : "Submit Request"}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
