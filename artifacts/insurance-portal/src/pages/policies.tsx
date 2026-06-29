import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useListPolicies, useListCustomers, useCreatePolicy, getListPoliciesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Search, Plus, FileText } from "lucide-react";

function statusClasses(status: string): string {
  const s = status.toLowerCase();
  if (["active", "issued", "approved", "paid", "renewed", "bound"].includes(s)) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (["draft", "quoted", "open", "in review", "pending documents", "pending", "under review"].includes(s)) return "bg-amber-100 text-amber-800 border-amber-200";
  if (["cancelled", "canceled", "denied", "expired", "closed", "rejected"].includes(s)) return "bg-rose-100 text-rose-800 border-rose-200";
  return "bg-slate-100 text-slate-800 border-slate-200";
}

const STATUS_OPTIONS = ["Draft", "Quoted", "Bound", "Issued", "Active", "Renewed", "Cancelled", "Expired"];

const EMPTY_FORM = {
  customerId: "",
  effectiveDate: "",
  expiryDate: "",
  deductible: "",
  vehicleMake: "",
  vehicleModel: "",
  vehicleYear: "",
  vehicleVin: "",
  coverageType: "",
  coverageLimit: "",
  underwritingNotes: "",
};

export default function Policies() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const params: { q?: string; status?: string } = {};
  if (q.trim()) params.q = q.trim();
  if (status !== "all") params.status = status;
  const { data: policies, isLoading } = useListPolicies(Object.keys(params).length ? params : undefined);
  const { data: customers } = useListCustomers();
  const createPolicy = useCreatePolicy();

  const setField = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleCreate = () => {
    createPolicy.mutate(
      {
        data: {
          customerId: form.customerId,
          effectiveDate: form.effectiveDate,
          expiryDate: form.expiryDate,
          deductible: Number(form.deductible) || 0,
          vehicleMake: form.vehicleMake,
          vehicleModel: form.vehicleModel,
          vehicleYear: Number(form.vehicleYear) || 0,
          vehicleVin: form.vehicleVin || undefined,
          coverageType: form.coverageType,
          coverageLimit: Number(form.coverageLimit) || 0,
          underwritingNotes: form.underwritingNotes || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPoliciesQueryKey() });
          toast({ title: "Policy created", description: "New draft policy added." });
          setForm(EMPTY_FORM);
          setOpen(false);
        },
        onError: (err) => {
          toast({ variant: "destructive", title: "Failed to create policy", description: (err as { data?: { error?: string } })?.data?.error ?? err.message });
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Policies</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" /> New Policy</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>New Policy</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5 col-span-2">
                <Label>Customer</Label>
                <Select value={form.customerId} onValueChange={(v) => setForm((p) => ({ ...p, customerId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger>
                  <SelectContent>
                    {customers?.map((c) => (
                      <SelectItem key={c.customerId} value={c.customerId}>{c.firstName} {c.lastName} — {c.email}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="effectiveDate">Effective Date</Label>
                <Input id="effectiveDate" type="date" value={form.effectiveDate} onChange={setField("effectiveDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="expiryDate">Expiry Date</Label>
                <Input id="expiryDate" type="date" value={form.expiryDate} onChange={setField("expiryDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vehicleMake">Vehicle Make</Label>
                <Input id="vehicleMake" value={form.vehicleMake} onChange={setField("vehicleMake")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vehicleModel">Vehicle Model</Label>
                <Input id="vehicleModel" value={form.vehicleModel} onChange={setField("vehicleModel")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vehicleYear">Vehicle Year</Label>
                <Input id="vehicleYear" type="number" value={form.vehicleYear} onChange={setField("vehicleYear")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vehicleVin">Vehicle VIN</Label>
                <Input id="vehicleVin" value={form.vehicleVin} onChange={setField("vehicleVin")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="coverageType">Coverage Type</Label>
                <Input id="coverageType" value={form.coverageType} onChange={setField("coverageType")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="coverageLimit">Coverage Limit</Label>
                <Input id="coverageLimit" type="number" value={form.coverageLimit} onChange={setField("coverageLimit")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="deductible">Deductible</Label>
                <Input id="deductible" type="number" value={form.deductible} onChange={setField("deductible")} />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label htmlFor="underwritingNotes">Underwriting Notes</Label>
                <Textarea id="underwritingNotes" value={form.underwritingNotes} onChange={setField("underwritingNotes")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={createPolicy.isPending}>
                {createPolicy.isPending ? "Creating..." : "Create Policy"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Policy Register</CardTitle>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="relative max-w-sm flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search policies..." value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-44"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : policies && policies.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Policy #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Premium</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {policies.map((p) => (
                  <TableRow key={p.policyNumber} className="cursor-pointer" onClick={() => navigate(`/policies/${p.policyNumber}`)}>
                    <TableCell className="font-mono text-xs">{p.policyNumber}</TableCell>
                    <TableCell className="font-medium">{p.customerName ?? "—"}</TableCell>
                    <TableCell>{[p.vehicleYear, p.vehicleMake, p.vehicleModel].filter(Boolean).join(" ") || "—"}</TableCell>
                    <TableCell><Badge variant="outline" className={statusClasses(p.status)}>{p.status}</Badge></TableCell>
                    <TableCell className="text-right">${p.premiumAmount.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon"><FileText /></EmptyMedia>
                <EmptyTitle>No policies found</EmptyTitle>
                <EmptyDescription>Try adjusting your filters or add a new policy.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
