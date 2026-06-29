import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetClaim,
  useListAdjusters,
  useAssignAdjuster,
  useSetClaimReserve,
  useAddClaimPayment,
  useUpdateClaimStatus,
  useCloseClaim,
  useAddClaimNote,
  getGetClaimQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ShieldAlert, FileText, MessageSquare, DollarSign } from "lucide-react";

function statusClasses(status: string): string {
  const s = status.toLowerCase();
  if (["active", "issued", "approved", "paid", "renewed", "bound"].includes(s)) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (["draft", "quoted", "open", "in review", "pending documents", "pending", "under review"].includes(s)) return "bg-amber-100 text-amber-800 border-amber-200";
  if (["cancelled", "canceled", "denied", "expired", "closed", "rejected"].includes(s)) return "bg-rose-100 text-rose-800 border-rose-200";
  return "bg-slate-100 text-slate-800 border-slate-200";
}

const STATUS_OPTIONS = ["Open", "In Review", "Pending Documents", "Approved", "Paid", "Denied", "Closed"];

export default function ClaimDetail() {
  const params = useParams();
  const claimNumber = params.claimNumber as string;
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [adjuster, setAdjuster] = useState("");
  const [reserve, setReserve] = useState("");
  const [payment, setPayment] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteAuthor, setNoteAuthor] = useState("");

  const { data: claim, isLoading } = useGetClaim(claimNumber);
  const { data: adjusters } = useListAdjusters();
  const assignAdjuster = useAssignAdjuster();
  const setClaimReserve = useSetClaimReserve();
  const addClaimPayment = useAddClaimPayment();
  const updateClaimStatus = useUpdateClaimStatus();
  const closeClaim = useCloseClaim();
  const addClaimNote = useAddClaimNote();

  const refetch = () => {
    queryClient.invalidateQueries({ queryKey: getGetClaimQueryKey(claimNumber) });
  };

  const onError = (action: string) => (err: { data?: unknown; message: string }) => {
    toast({ variant: "destructive", title: `${action} failed`, description: (err as { data?: { error?: string } })?.data?.error ?? err.message });
  };

  const isClosed = (claim?.status ?? "").toLowerCase() === "closed";

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-32" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!claim) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><ShieldAlert /></EmptyMedia>
          <EmptyTitle>Claim not found</EmptyTitle>
          <EmptyDescription>The requested claim could not be located.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const handleAssign = () => {
    assignAdjuster.mutate(
      { claimNumber, data: { adjuster } },
      { onSuccess: () => { refetch(); toast({ title: "Adjuster assigned" }); setAdjuster(""); }, onError: onError("Assign adjuster") }
    );
  };
  const handleReserve = () => {
    setClaimReserve.mutate(
      { claimNumber, data: { reserveAmount: Number(reserve) || 0 } },
      { onSuccess: () => { refetch(); toast({ title: "Reserve set" }); setReserve(""); }, onError: onError("Set reserve") }
    );
  };
  const handlePayment = () => {
    addClaimPayment.mutate(
      { claimNumber, data: { amount: Number(payment) || 0 } },
      { onSuccess: () => { refetch(); toast({ title: "Payment issued" }); setPayment(""); }, onError: onError("Add payment") }
    );
  };
  const handleStatus = () => {
    updateClaimStatus.mutate(
      { claimNumber, data: { status: newStatus } },
      { onSuccess: () => { refetch(); toast({ title: "Status updated" }); setNewStatus(""); }, onError: onError("Update status") }
    );
  };
  const handleClose = () => {
    closeClaim.mutate(
      { claimNumber },
      { onSuccess: () => { refetch(); toast({ title: "Claim closed" }); }, onError: onError("Close claim") }
    );
  };
  const handleNote = () => {
    addClaimNote.mutate(
      { claimNumber, data: { text: noteText, author: noteAuthor || undefined } },
      { onSuccess: () => { refetch(); toast({ title: "Note added" }); setNoteText(""); setNoteAuthor(""); }, onError: onError("Add note") }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => navigate("/claims")}><ArrowLeft className="h-4 w-4" /></Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-mono">{claim.claimNumber}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="outline" className={statusClasses(claim.status)}>{claim.status}</Badge>
            <span className="text-sm text-muted-foreground">{claim.lossType}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Claim Amount</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">${claim.claimAmount.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Reserve Amount</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">${claim.reserveAmount.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Paid Amount</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">${claim.paidAmount.toLocaleString()}</div></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Claim Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
            <div><div className="text-muted-foreground">Policy #</div><div className="font-mono text-xs cursor-pointer hover:underline" onClick={() => navigate(`/policies/${claim.policyNumber}`)}>{claim.policyNumber}</div></div>
            <div><div className="text-muted-foreground">Customer</div><div className="font-medium cursor-pointer hover:underline" onClick={() => navigate(`/customers/${claim.customerId}`)}>{claim.customerName ?? claim.customerId}</div></div>
            <div><div className="text-muted-foreground">Incident Date</div><div className="font-medium">{claim.incidentDate}</div></div>
            <div><div className="text-muted-foreground">Reported Date</div><div className="font-medium">{claim.reportedDate}</div></div>
            <div><div className="text-muted-foreground">Loss Type</div><div className="font-medium">{claim.lossType}</div></div>
            <div><div className="text-muted-foreground">Adjuster</div><div className="font-medium">{claim.adjuster ?? "Unassigned"}</div></div>
            <div className="col-span-2 md:col-span-4"><div className="text-muted-foreground">Loss Description</div><div className="font-medium">{claim.lossDescription ?? "—"}</div></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5" /> Actions</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {isClosed && (
            <p className="text-sm text-muted-foreground">This claim is closed. Only notes can be added.</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Assign Adjuster</Label>
              <div className="flex gap-2">
                <Select value={adjuster} onValueChange={setAdjuster} disabled={isClosed}>
                  <SelectTrigger><SelectValue placeholder="Select adjuster" /></SelectTrigger>
                  <SelectContent>
                    {adjusters?.map((a) => (
                      <SelectItem key={a.adjusterId} value={a.name}>{a.name} — {a.region}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={handleAssign} disabled={isClosed || !adjuster || assignAdjuster.isPending}>Assign</Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Update Status</Label>
              <div className="flex gap-2">
                <Select value={newStatus} onValueChange={setNewStatus} disabled={isClosed}>
                  <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button onClick={handleStatus} disabled={isClosed || !newStatus || updateClaimStatus.isPending}>Update</Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Set Reserve</Label>
              <div className="flex gap-2">
                <Input type="number" placeholder="Reserve amount" value={reserve} onChange={(e) => setReserve(e.target.value)} disabled={isClosed} />
                <Button onClick={handleReserve} disabled={isClosed || !reserve || setClaimReserve.isPending}>Set</Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Add Payment</Label>
              <div className="flex gap-2">
                <Input type="number" placeholder="Payment amount" value={payment} onChange={(e) => setPayment(e.target.value)} disabled={isClosed} />
                <Button onClick={handlePayment} disabled={isClosed || !payment || addClaimPayment.isPending}>Pay</Button>
              </div>
            </div>
          </div>
          <div className="pt-2">
            <Button variant="destructive" onClick={handleClose} disabled={isClosed || closeClaim.isPending}>Close Claim</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><MessageSquare className="h-5 w-5" /> Notes</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <Input className="md:col-span-1" placeholder="Author (optional)" value={noteAuthor} onChange={(e) => setNoteAuthor(e.target.value)} />
              <Textarea className="md:col-span-3" placeholder="Add a note..." value={noteText} onChange={(e) => setNoteText(e.target.value)} />
            </div>
            <Button onClick={handleNote} disabled={!noteText || addClaimNote.isPending}>Add Note</Button>
          </div>
          {claim.notes && claim.notes.length > 0 ? (
            <div className="space-y-3">
              {claim.notes.map((n) => (
                <div key={n.id} className="border-l-2 border-border pl-4 py-1">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium">{n.author}</span>
                    <span className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{n.text}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No notes yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Documents</CardTitle></CardHeader>
        <CardContent>
          {claim.documents && claim.documents.length > 0 ? (
            <div className="space-y-2">
              {claim.documents.map((d) => (
                <div key={d.id} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="font-medium text-sm">{d.name}</div>
                      <div className="text-xs text-muted-foreground">{d.docType}</div>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{new Date(d.uploadedAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No documents uploaded.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
