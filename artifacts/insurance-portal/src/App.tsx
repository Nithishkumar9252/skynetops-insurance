import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Customers from "@/pages/customers";
import CustomerDetail from "@/pages/customer-detail";
import Policies from "@/pages/policies";
import PolicyDetail from "@/pages/policy-detail";
import Claims from "@/pages/claims";
import ClaimDetail from "@/pages/claim-detail";
import ClaimSearch from "@/pages/claim-search";
import Reports from "@/pages/reports";
import AiOps from "@/pages/ai-ops";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/customers" component={Customers} />
        <Route path="/customers/:customerId" component={CustomerDetail} />
        <Route path="/policies" component={Policies} />
        <Route path="/policies/:policyNumber" component={PolicyDetail} />
        <Route path="/claims" component={Claims} />
        <Route path="/claims/:claimNumber" component={ClaimDetail} />
        <Route path="/claim-search" component={ClaimSearch} />
        <Route path="/reports" component={Reports} />
        <Route path="/ai-ops" component={AiOps} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
