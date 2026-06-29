// In-memory simulation of the claim-search-service Kubernetes deployment.
// In a real AKS cluster this state lives in the cluster; here we emulate
// "kubectl scale deployment claim-search-service --replicas=N" so the demo
// outage/recovery flow works locally without a cluster.

export const NAMESPACE = "insurance-demo";

const state = {
  claimSearchReplicas: 1,
};

export function getClaimSearchReplicas(): number {
  return state.claimSearchReplicas;
}

export function setClaimSearchReplicas(replicas: number): number {
  state.claimSearchReplicas = Math.max(0, Math.min(5, Math.round(replicas)));
  return state.claimSearchReplicas;
}

export function isClaimSearchAvailable(): boolean {
  return state.claimSearchReplicas > 0;
}
