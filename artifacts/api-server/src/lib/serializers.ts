import type {
  Customer,
  Policy,
  Claim,
  ClaimNote,
  ClaimDocument,
  Adjuster,
} from "@workspace/db";

const num = (v: string | number | null): number =>
  v === null ? 0 : typeof v === "number" ? v : Number(v);

const iso = (d: Date | string): string =>
  d instanceof Date ? d.toISOString() : new Date(d).toISOString();

export function serializeCustomer(c: Customer) {
  return {
    customerId: c.customerId,
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    phone: c.phone,
    addressLine: c.addressLine,
    city: c.city,
    state: c.state,
    zip: c.zip,
    dateOfBirth: c.dateOfBirth,
    createdAt: iso(c.createdAt),
  };
}

export function serializePolicy(p: Policy, customerName?: string | null) {
  return {
    policyNumber: p.policyNumber,
    customerId: p.customerId,
    customerName: customerName ?? null,
    lineOfBusiness: p.lineOfBusiness,
    effectiveDate: p.effectiveDate,
    expiryDate: p.expiryDate,
    premiumAmount: num(p.premiumAmount),
    deductible: num(p.deductible),
    status: p.status,
    vehicleMake: p.vehicleMake,
    vehicleModel: p.vehicleModel,
    vehicleYear: p.vehicleYear,
    vehicleVin: p.vehicleVin,
    coverageType: p.coverageType,
    coverageLimit: p.coverageLimit === null ? null : num(p.coverageLimit),
    underwritingNotes: p.underwritingNotes,
    createdAt: iso(p.createdAt),
  };
}

export function serializeClaim(c: Claim, customerName?: string | null) {
  return {
    claimNumber: c.claimNumber,
    policyNumber: c.policyNumber,
    customerId: c.customerId,
    customerName: customerName ?? null,
    incidentDate: c.incidentDate,
    reportedDate: c.reportedDate,
    lossType: c.lossType,
    lossDescription: c.lossDescription,
    claimAmount: num(c.claimAmount),
    reserveAmount: num(c.reserveAmount),
    paidAmount: num(c.paidAmount),
    adjuster: c.adjuster,
    status: c.status,
    createdAt: iso(c.createdAt),
  };
}

export function serializeClaimNote(n: ClaimNote) {
  return {
    id: n.id,
    claimNumber: n.claimNumber,
    author: n.author,
    text: n.text,
    createdAt: iso(n.createdAt),
  };
}

export function serializeClaimDocument(d: ClaimDocument) {
  return {
    id: d.id,
    claimNumber: d.claimNumber,
    name: d.name,
    docType: d.docType,
    uploadedAt: iso(d.uploadedAt),
  };
}

export function serializeAdjuster(a: Adjuster) {
  return {
    adjusterId: a.adjusterId,
    name: a.name,
    email: a.email,
    region: a.region,
  };
}
