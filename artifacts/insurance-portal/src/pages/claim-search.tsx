import { useState } from "react";
import { Link } from "wouter";
import { useSearchClaims, getSearchClaimsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Search, FileSearch, AlertCircle } from "lucide-react";

function statusClasses(status: string): string {
  const s = status.toLowerCase();
  if (["active", "issued", "approved", "paid", "renewed", "bound"].includes(s)) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (["draft", "quoted", "open", "in review", "pending documents", "pending", "under review"].includes(s)) return "bg-amber-100 text-amber-800 border-amber-200";
  if (["cancelled", "canceled", "denied", "expired", "closed", "rejected"].includes(s)) return "bg-rose-100 text-rose-800 border-rose-200";
  return "bg-slate-100 text-slate-800 border-slate-200";
}

export default function ClaimSearch() {
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");

  const searchParams = q.trim() ? { q: q.trim() } : undefined;
  const { data: claims, isLoading, isFetching, error } = useSearchClaims(
    searchParams,
    { query: { queryKey: getSearchClaimsQueryKey(searchParams), enabled: q.trim().length > 0 } }
  );

  const isUnavailable = (error as { status?: number } | null)?.status === 503;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Claim Search</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileSearch className="h-5 w-5" /> Search Claims</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex gap-2 max-w-xl"
            onSubmit={(e) => { e.preventDefault(); setQ(input); }}
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search by claim number, customer, loss type..." value={input} onChange={(e) => setInput(e.target.value)} />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </CardContent>
      </Card>

      {isUnavailable && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Service Unavailable</AlertTitle>
          <AlertDescription>
            <p>Claim Search API is currently unavailable. AI/Ops recommendation: validate claim-search-service pod health and restore service replicas.</p>
            <p className="mt-2">
              Head to the <Link href="/ai-ops" className="underline font-medium">AI/Ops Sim</Link> page to diagnose and restore the service.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {q.trim() && !isUnavailable && (
        <Card>
          <CardHeader>
            <CardTitle>Results</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading || isFetching ? (
              <div className="space-y-2">
                {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12" />)}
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
                    <TableRow key={c.claimNumber}>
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
                  <EmptyMedia variant="icon"><FileSearch /></EmptyMedia>
                  <EmptyTitle>No matching claims</EmptyTitle>
                  <EmptyDescription>No claims matched "{q}". Try a different query.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
