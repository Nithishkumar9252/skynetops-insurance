import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Pie, PieChart, Cell } from "recharts";
import { FileStack } from "lucide-react";

const policyConfig = { count: { label: "Policies", color: "hsl(var(--chart-1))" } } satisfies ChartConfig;
const claimConfig = { count: { label: "Claims", color: "hsl(var(--chart-3))" } } satisfies ChartConfig;

const PIE_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export default function Reports() {
  const { data: summary, isLoading } = useGetDashboardSummary();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const claimPieData = summary.claimStatusBreakdown.map((s, i) => ({ ...s, fill: PIE_COLORS[i % PIE_COLORS.length] }));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2"><FileStack className="h-7 w-7" /> Reports</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Active Policies</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{summary.activePolicies.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Open Claims</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{summary.openClaims.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Premium</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">${summary.totalPremium.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Reserve</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">${summary.totalReserve.toLocaleString()}</div></CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Policy Status Breakdown</CardTitle></CardHeader>
          <CardContent>
            {summary.policyStatusBreakdown.length > 0 ? (
              <ChartContainer config={policyConfig} className="min-h-[300px] w-full">
                <BarChart accessibilityLayer data={summary.policyStatusBreakdown}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="status" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="count" fill="var(--color-count)" radius={4} />
                </BarChart>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">No policy data available.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Claim Status Breakdown</CardTitle></CardHeader>
          <CardContent>
            {claimPieData.length > 0 ? (
              <ChartContainer config={claimConfig} className="min-h-[300px] w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="status" />} />
                  <Pie data={claimPieData} dataKey="count" nameKey="status" outerRadius={110} label>
                    {claimPieData.map((entry) => (
                      <Cell key={entry.status} fill={entry.fill} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">No claim data available.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
