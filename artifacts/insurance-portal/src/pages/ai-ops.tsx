import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetServiceHealth,
  useGetOpsStatus,
  useScaleClaimSearch,
  useRecommendForOutage,
  useApproveRecommendation,
  useRejectRecommendation,
  getGetServiceHealthQueryKey,
  getGetOpsStatusQueryKey,
  type AiRecommendation,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Activity, CheckCircle2, AlertCircle, Sparkles, Server, Cpu } from "lucide-react";

export default function AiOps() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [recommendation, setRecommendation] = useState<AiRecommendation | null>(null);

  const { data: services, isLoading: loadingServices } = useGetServiceHealth({ query: { queryKey: getGetServiceHealthQueryKey(), refetchInterval: 4000 } });
  const { data: ops, isLoading: loadingOps } = useGetOpsStatus({ query: { queryKey: getGetOpsStatusQueryKey(), refetchInterval: 4000 } });

  const scaleClaimSearch = useScaleClaimSearch();
  const recommendForOutage = useRecommendForOutage();
  const approveRecommendation = useApproveRecommendation();
  const rejectRecommendation = useRejectRecommendation();

  const refetchOps = () => {
    queryClient.invalidateQueries({ queryKey: getGetServiceHealthQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetOpsStatusQueryKey() });
  };

  const onScaleError = (err: { data?: unknown; message: string }) => {
    toast({ variant: "destructive", title: "Scaling failed", description: (err as { data?: { error?: string } })?.data?.error ?? err.message });
  };

  const handleScale = (replicas: number) => {
    scaleClaimSearch.mutate(
      { data: { replicas } },
      {
        onSuccess: () => {
          refetchOps();
          toast({ title: `Scaled claim-search to ${replicas}`, description: replicas === 0 ? "Service taken offline." : "Service replicas restored." });
        },
        onError: onScaleError,
      }
    );
  };

  const handleRecommend = () => {
    recommendForOutage.mutate(undefined, {
      onSuccess: (rec) => {
        setRecommendation(rec);
        toast({ title: "AI recommendation generated" });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Recommendation failed", description: (err as { data?: { error?: string } })?.data?.error ?? err.message });
      },
    });
  };

  const handleApprove = () => {
    if (!recommendation) return;
    approveRecommendation.mutate(
      { data: { recommendationId: recommendation.recommendationId, decision: "approved" } },
      {
        onSuccess: () => {
          scaleClaimSearch.mutate(
            { data: { replicas: 1 } },
            {
              onSuccess: () => {
                refetchOps();
                setRecommendation(null);
                toast({ title: "Recommendation approved", description: "claim-search-service restored to 1 replica." });
              },
              onError: onScaleError,
            }
          );
        },
        onError: (err) => {
          toast({ variant: "destructive", title: "Approval failed", description: (err as { data?: { error?: string } })?.data?.error ?? err.message });
        },
      }
    );
  };

  const handleReject = () => {
    if (!recommendation) return;
    rejectRecommendation.mutate(
      { data: { recommendationId: recommendation.recommendationId, decision: "rejected" } },
      {
        onSuccess: () => {
          setRecommendation(null);
          toast({ title: "Recommendation rejected" });
        },
        onError: (err) => {
          toast({ variant: "destructive", title: "Rejection failed", description: (err as { data?: { error?: string } })?.data?.error ?? err.message });
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2"><Cpu className="h-7 w-7" /> AI / Ops Simulation</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Server className="h-5 w-5" /> Cluster Status</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingOps ? (
            <Skeleton className="h-24" />
          ) : ops ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg border">
                <div className="text-sm text-muted-foreground">Namespace</div>
                <div className="text-lg font-medium font-mono">{ops.namespace}</div>
              </div>
              <div className="p-4 rounded-lg border">
                <div className="text-sm text-muted-foreground">claim-search Replicas</div>
                <div className="text-lg font-bold">{ops.claimSearchReplicas}</div>
              </div>
              <div className={`p-4 rounded-lg border ${ops.claimSearchAvailable ? "bg-emerald-50 border-emerald-200" : "bg-destructive/10 border-destructive/50"}`}>
                <div className="text-sm text-muted-foreground">claim-search Availability</div>
                <div className="flex items-center gap-2 mt-1">
                  {ops.claimSearchAvailable ? (
                    <Badge variant="outline" className="bg-emerald-100 text-emerald-800 border-emerald-200">Available</Badge>
                  ) : (
                    <Badge variant="outline" className="bg-rose-100 text-rose-800 border-rose-200">Unavailable</Badge>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3 mt-4">
            <Button variant="destructive" disabled={scaleClaimSearch.isPending} onClick={() => handleScale(0)}>Scale claim-search to 0</Button>
            <Button disabled={scaleClaimSearch.isPending} onClick={() => handleScale(1)}>Scale to 1</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5" /> Live Service Health</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingServices ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : services ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map((service) => (
                <div key={service.name} className={`flex items-center justify-between p-4 rounded-lg border ${service.status === "healthy" ? "bg-card border-border" : "bg-destructive/10 border-destructive/50"}`}>
                  <div className="flex flex-col">
                    <span className="font-medium">{service.name}</span>
                    <span className="text-xs text-muted-foreground">{service.replicas} replicas · {service.latencyMs}ms</span>
                  </div>
                  {service.status === "healthy" ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-destructive animate-pulse" />
                  )}
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {ops && !ops.claimSearchAvailable && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> AI Incident Response</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Outage detected</AlertTitle>
              <AlertDescription>claim-search-service is unavailable. Generate an AI recommendation to remediate.</AlertDescription>
            </Alert>

            {!recommendation ? (
              <Button disabled={recommendForOutage.isPending} onClick={handleRecommend}>
                <Sparkles className="h-4 w-4" /> {recommendForOutage.isPending ? "Analyzing..." : "Get AI Recommendation"}
              </Button>
            ) : (
              <div className="rounded-lg border p-5 space-y-4 bg-card">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Recommended Action</div>
                    <div className="text-lg font-semibold">{recommendation.recommendedAction}</div>
                  </div>
                  <Badge variant="outline" className="bg-slate-100 text-slate-800 border-slate-200">
                    {Math.round(recommendation.confidence * 100)}% confidence
                  </Badge>
                </div>

                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Context</div>
                  <p className="text-sm">{recommendation.context}</p>
                </div>

                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Reasoning</div>
                  <p className="text-sm text-muted-foreground">{recommendation.reasoning}</p>
                </div>

                {recommendation.suggestedCommand && (
                  <div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Suggested Command</div>
                    <pre className="rounded-md bg-sidebar text-sidebar-foreground p-3 text-xs font-mono overflow-x-auto">
                      <code>{recommendation.suggestedCommand}</code>
                    </pre>
                  </div>
                )}

                {recommendation.requiresHumanApproval && (
                  <div className="text-xs text-amber-700">This action requires human approval before execution.</div>
                )}

                <div className="flex gap-3 pt-2">
                  <Button disabled={approveRecommendation.isPending || scaleClaimSearch.isPending} onClick={handleApprove}>
                    {approveRecommendation.isPending || scaleClaimSearch.isPending ? "Restoring..." : "Approve & Restore"}
                  </Button>
                  <Button variant="outline" disabled={rejectRecommendation.isPending} onClick={handleReject}>Reject</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
