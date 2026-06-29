import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetPolicy,
  useQuotePolicy,
  useBindPolicy,
  useIssuePolicy,
  useRenewPolicy,
  useCancelPolicy,
  useEndorsePolicy,
  getGetPolicyQueryKey,
} from "@workspace/api-client-react";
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
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, FileText, ShieldAlert, FilePlus2 } from "lucide-react";

function statusClasses(status: string): string {
  const s = status.toLowerCase();
  if (["active", "issued", "approved", "paid", "renewed", "bound"].includes(s)) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (["draft", "quoted", "open", "in review", "pending documents", "pending", "under review"].includes(s)) return "bg-amber-100 text-amber-800 border-amber-200";
  if (["cancelled", "canceled", "denied", "expired", "closed", "rejected"].includes(s)) return "bg-rose-100 text-rose-800 border-rose-200";
  return "bg-slate-100 text-slate-800 border-slate-200";
}

const EMPTY_ENDORSE = {
  description: "",
  premiumDelta: "",
  coverageLimit: "",
  deductible: "",
};

export default function PolicyDetail() {
  const params = useParams();
  const policyNumber = params.policyNumber as string;
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [endorseOpen, setEndorseOpen] = useState(false);
  const [endorse, setEndorse] = useState(EMPTY_ENDORSE);

  const { data: policy, isLoading } = useGetPolicy(policyNumber);
  const quotePolicy = useQuotePolicy();
  const bindPolicy = useBindPolicy();
  const issuePolicy = useIssuePolicy();
  const renewPolicy = useRenewPolicy();
  const cancelPolicy = useCancelPolicy();
  const endorsePolicy = useEndorsePolicy();

  const refetch = () => {
    queryClient.invalidateQueries({ queryKey: getGetPolicyQueryKey(policyNumber) });
  };

  const onError = (action: string) => (err: { data?: unknown; message: string }) => {
    toast({ variant: "destructive", title: `${action} failed`, description: (err as { data?: { error?: string } })?.data?.error ?? err.message });
  };

  const onSuccess = (msg: string) => () => {
    refetch();
    toast({ title: msg });
  };

  const status = (policy?.status ?? "").toLowerCase();
  const lifecyclePending =
    quotePolicy.isPending || bindPolicy.isPending || issuePolicy.isPending || renewPolicy.isPending || cancelPolicy.isPending;

  const handleEndorse = () => {
    endorsePolicy.mutate(
      {
        policyNumber,
        data: {
          description: endorse.description,
          premiumDelta: endorse.premiumDelta === "" ? undefined : Number(endorse.premiumDelta),
          coverageLimit: endorse.coverageLimit === "" ? undefined : Number(endorse.coverageLimit),
          deductible: endorse.deductible === "" ? undefined : Number(endorse.deductible),
        },
      },
      {
        onSuccess: () => {
          refetch();
          toast({ title: "Endorsement applied" });
          setEndorse(EMPTY_ENDORSE);
          setEndorseOpen(false);
        },
        onError: onError("Endorsement"),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!policy) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText /></EmptyMedia>
          <EmptyTitle>Policy not found</EmptyTitle>
          <EmptyDescription>The requested policy could not be located.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => navigate("/policies")}><ArrowLeft className="h-4 w-4" /></Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-mono">{policy.policyNumber}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className={statusClasses(policy.status)}>{policy.status}</Badge>
              <span className="text-sm text-muted-foreground">{policy.lineOfBusiness}</span>
            </div>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2"><FileText className="h-5 w-5" /> Lifecycle Actions</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {status === "draft" && (
              <Button disabled={lifecyclePending} onClick={() => quotePolicy.mutate({ policyNumber }, { onSuccess: onSuccess("Policy quoted"), onError: onError("Quote") })}>Quote</Button>
            )}
            {status === "quoted" && (
              <Button disabled={lifecyclePending} onClick={() => bindPolicy.mutate({ policyNumber }, { onSuccess: onSuccess("Policy bound"), onError: onError("Bind") })}>Bind</Button>
            )}
            {status === "bound" && (
              <Button disabled={lifecyclePending} onClick={() => issuePolicy.mutate({ policyNumber }, { onSuccess: onSuccess("Policy issued"), onError: onError("Issue") })}>Issue</Button>
            )}
            {["issued", "active", "renewed"].includes(status) && (
              <Button disabled={lifecyclePending} onClick={() => renewPolicy.mutate({ policyNumber }, { onSuccess: onSuccess("Policy renewed"), onError: onError("Renew") })}>Renew</Button>
            )}
            {!["cancelled", "canceled", "expired"].includes(status) && (
              <Button variant="destructive" disabled={lifecyclePending} onClick={() => cancelPolicy.mutate({ policyNumber }, { onSuccess: onSuccess("Policy cancelled"), onError: onError("Cancel") })}>Cancel</Button>
            )}
            <Dialog open={endorseOpen} onOpenChange={setEndorseOpen}>
              <DialogTrigger asChild>
                <Button variant="outline"><FilePlus2 className="h-4 w-4" /> Endorsement</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New Endorsement</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" value={endorse.description} onChange={(e) => setEndorse((p) => ({ ...p, description: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="premiumDelta">Premium Delta</Label>
                      <Input id="premiumDelta" type="number" value={endorse.premiumDelta} onChange={(e) => setEndorse((p) => ({ ...p, premiumDelta: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="coverageLimit">Coverage Limit</Label>
                      <Input id="coverageLimit" type="number" value={endorse.coverageLimit} onChange={(e) => setEndorse((p) => ({ ...p, coverageLimit: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="deductible">Deductible</Label>
                      <Input id="deductible" type="number" value={endorse.deductible} onChange={(e) => setEndorse((p) => ({ ...p, deductible: e.target.value }))} />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setEndorseOpen(false)}>Cancel</Button>
                  <Button onClick={handleEndorse} disabled={endorsePolicy.isPending || !endorse.description}>
                    {endorsePolicy.isPending ? "Applying..." : "Apply Endorsement"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Policy Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
            <div><div className="text-muted-foreground">Customer</div><div className="font-medium cursor-pointer hover:underline" onClick={() => navigate(`/customers/${policy.customerId}`)}>{policy.customerName ?? policy.customerId}</div></div>
            <div><div className="text-muted-foreground">Line of Business</div><div className="font-medium">{policy.lineOfBusiness}</div></div>
            <div><div className="text-muted-foreground">Effective Date</div><div className="font-medium">{policy.effectiveDate}</div></div>
            <div><div className="text-muted-foreground">Expiry Date</div><div className="font-medium">{policy.expiryDate}</div></div>
            <div><div className="text-muted-foreground">Premium</div><div className="font-medium">${policy.premiumAmount.toLocaleString()}</div></div>
            <div><div className="text-muted-foreground">Deductible</div><div className="font-medium">${policy.deductible.toLocaleString()}</div></div>
            <div><div className="text-muted-foreground">Coverage Type</div><div className="font-medium">{policy.coverageType ?? "—"}</div></div>
            <div><div className="text-muted-foreground">Coverage Limit</div><div className="font-medium">{policy.coverageLimit != null ? `$${policy.coverageLimit.toLocaleString()}` : "—"}</div></div>
            <div><div className="text-muted-foreground">Vehicle</div><div className="font-medium">{[policy.vehicleYear, policy.vehicleMake, policy.vehicleModel].filter(Boolean).join(" ") || "—"}</div></div>
            <div><div className="text-muted-foreground">VIN</div><div className="font-medium font-mono text-xs">{policy.vehicleVin ?? "—"}</div></div>
            <div className="col-span-2 md:col-span-4"><div className="text-muted-foreground">Underwriting Notes</div><div className="font-medium">{policy.underwritingNotes ?? "—"}</div></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5" /> Claims</CardTitle>
        </CardHeader>
        <CardContent>
          {policy.claims && policy.claims.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Claim #</TableHead>
                  <TableHead>Loss Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {policy.claims.map((c) => (
                  <TableRow key={c.claimNumber} className="cursor-pointer" onClick={() => navigate(`/claims/${c.claimNumber}`)}>
                    <TableCell className="font-mono text-xs">{c.claimNumber}</TableCell>
                    <TableCell>{c.lossType}</TableCell>
                    <TableCell><Badge variant="outline" className={statusClasses(c.status)}>{c.status}</Badge></TableCell>
                    <TableCell className="text-right">${c.claimAmount.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground">No claims filed against this policy.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
