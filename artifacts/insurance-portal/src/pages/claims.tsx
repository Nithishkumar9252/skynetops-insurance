import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useListClaims, useListPolicies, useCreateClaim, getListClaimsQueryKey } from "@workspace/api-client-react";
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
import { Search, Plus, ShieldAlert } from "lucide-react";

function statusClasses(status: string): string {
  const s = status.toLowerCase();
  if (["active", "issued", "approved", "paid", "renewed", "bound"].includes(s)) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (["draft", "quoted", "open", "in review", "pending documents", "pending", "under review"].includes(s)) return "bg-amber-100 text-amber-800 border-amber-200";
  if (["cancelled", "canceled", "denied", "expired", "closed", "rejected"].includes(s)) return "bg-rose-100 text-rose-800 border-rose-200";
  return "bg-slate-100 text-slate-800 border-slate-200";
}

const STATUS_OPTIONS = ["Open", "In Review", "Pending Documents", "Approved", "Paid", "Denied", "Closed"];

const EMPTY_FORM = {
  policyNumber: "",
  incidentDate: "",
  lossType: "",
  lossDescription: "",
  claimAmount: "",
};

export default function Claims() {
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
  const { data: claims, isLoading } = useListClaims(Object.keys(params).length ? params : undefined);
  const { data: policies } = useListPolicies();
  const createClaim = useCreateClaim();

  const setField = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleCreate = () => {
    createClaim.mutate(
      {
        data: {
          policyNumber: form.policyNumber,
          incidentDate: form.incidentDate,
          lossType: form.lossType,
          lossDescription: form.lossDescription || undefined,
          claimAmount: Number(form.claimAmount) || 0,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListClaimsQueryKey() });
          toast({ title: "Claim filed", description: "New claim (FNOL) created." });
          setForm(EMPTY_FORM);
          setOpen(false);
        },
        onError: (err) => {
          toast({ variant: "destructive", title: "Failed to file claim", description: (err as { data?: { error?: string } })?.data?.error ?? err.message });
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Claims</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" /> New Claim</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Claim (FNOL)</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Policy</Label>
                <Select value={form.policyNumber} onValueChange={(v) => setForm((p) => ({ ...p, policyNumber: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select a policy" /></SelectTrigger>
                  <SelectContent>
                    {policies?.map((p) => (
                      <SelectItem key={p.policyNumber} value={p.policyNumber}>{p.policyNumber} — {p.customerName ?? p.customerId}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="incidentDate">Incident Date</Label>
                  <Input id="incidentDate" type="date" value={form.incidentDate} onChange={setField("incidentDate")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lossType">Loss Type</Label>
                  <Input id="lossType" value={form.lossType} onChange={setField("lossType")} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="claimAmount">Claim Amount</Label>
                <Input id="claimAmount" type="number" value={form.claimAmount} onChange={setField("claimAmount")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lossDescription">Loss Description</Label>
                <Textarea id="lossDescription" value={form.lossDescription} onChange={setField("lossDescription")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={createClaim.isPending}>
                {createClaim.isPending ? "Filing..." : "File Claim"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5" /> Claims Register</CardTitle>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="relative max-w-sm flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search claims..." value={q} onChange={(e) => setQ(e.target.value)} />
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
          ) : claims && claims.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Claim #</TableHead>
                  <TableHead>Policy #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Loss Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {claims.map((c) => (
                  <TableRow key={c.claimNumber} className="cursor-pointer" onClick={() => navigate(`/claims/${c.claimNumber}`)}>
                    <TableCell className="font-mono text-xs">{c.claimNumber}</TableCell>
                    <TableCell className="font-mono text-xs">{c.policyNumber}</TableCell>
                    <TableCell className="font-medium">{c.customerName ?? "—"}</TableCell>
                    <TableCell>{c.lossType}</TableCell>
                    <TableCell><Badge variant="outline" className={statusClasses(c.status)}>{c.status}</Badge></TableCell>
                    <TableCell className="text-right">${c.claimAmount.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon"><ShieldAlert /></EmptyMedia>
                <EmptyTitle>No claims found</EmptyTitle>
                <EmptyDescription>Try adjusting your filters or file a new claim.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
