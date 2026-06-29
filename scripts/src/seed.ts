import {
  db,
  pool,
  customersTable,
  policiesTable,
  claimsTable,
  claimNotesTable,
  claimDocumentsTable,
  adjustersTable,
} from "@workspace/db";

async function reset() {
  await db.delete(claimNotesTable);
  await db.delete(claimDocumentsTable);
  await db.delete(claimsTable);
  await db.delete(policiesTable);
  await db.delete(adjustersTable);
  await db.delete(customersTable);
}

const cust = (n: number) => `CUST-${String(n).padStart(4, "0")}`;
const pol = (n: number) => `POL-${String(n).padStart(4, "0")}`;
const clm = (n: number) => `CLM-${String(n).padStart(4, "0")}`;

async function seed() {
  await reset();

  const adjusters = [
    { adjusterId: "ADJ-0001", name: "Dana Whitfield", email: "dana.whitfield@insuresuite.example", region: "Northeast" },
    { adjusterId: "ADJ-0002", name: "Marcus Lee", email: "marcus.lee@insuresuite.example", region: "West" },
    { adjusterId: "ADJ-0003", name: "Priya Raman", email: "priya.raman@insuresuite.example", region: "Midwest" },
    { adjusterId: "ADJ-0004", name: "Sofia Castillo", email: "sofia.castillo@insuresuite.example", region: "South" },
    { adjusterId: "ADJ-0005", name: "Tom Becker", email: "tom.becker@insuresuite.example", region: "Southwest" },
  ];
  await db.insert(adjustersTable).values(adjusters);

  const customers = [
    { customerId: cust(1), firstName: "Alice", lastName: "Nguyen", email: "alice.nguyen@example.com", phone: "(617) 555-0142", addressLine: "42 Beacon St", city: "Boston", state: "MA", zip: "02108", dateOfBirth: "1985-04-12" },
    { customerId: cust(2), firstName: "Brian", lastName: "Carter", email: "brian.carter@example.com", phone: "(415) 555-0188", addressLine: "918 Market St", city: "San Francisco", state: "CA", zip: "94103", dateOfBirth: "1979-11-03" },
    { customerId: cust(3), firstName: "Carmen", lastName: "Ortiz", email: "carmen.ortiz@example.com", phone: "(312) 555-0119", addressLine: "55 Wacker Dr", city: "Chicago", state: "IL", zip: "60601", dateOfBirth: "1990-07-22" },
    { customerId: cust(4), firstName: "David", lastName: "Kim", email: "david.kim@example.com", phone: "(206) 555-0177", addressLine: "300 Pine St", city: "Seattle", state: "WA", zip: "98101", dateOfBirth: "1982-01-30" },
    { customerId: cust(5), firstName: "Elena", lastName: "Petrova", email: "elena.petrova@example.com", phone: "(305) 555-0163", addressLine: "78 Ocean Dr", city: "Miami", state: "FL", zip: "33139", dateOfBirth: "1995-09-15" },
    { customerId: cust(6), firstName: "Frank", lastName: "Murphy", email: "frank.murphy@example.com", phone: "(214) 555-0151", addressLine: "201 Elm St", city: "Dallas", state: "TX", zip: "75201", dateOfBirth: "1976-06-08" },
    { customerId: cust(7), firstName: "Grace", lastName: "Adeyemi", email: "grace.adeyemi@example.com", phone: "(404) 555-0134", addressLine: "12 Peachtree St", city: "Atlanta", state: "GA", zip: "30303", dateOfBirth: "1988-12-19" },
    { customerId: cust(8), firstName: "Henry", lastName: "Schultz", email: "henry.schultz@example.com", phone: "(602) 555-0125", addressLine: "640 Central Ave", city: "Phoenix", state: "AZ", zip: "85004", dateOfBirth: "1972-03-27" },
    { customerId: cust(9), firstName: "Isabel", lastName: "Romano", email: "isabel.romano@example.com", phone: "(303) 555-0198", addressLine: "88 Larimer St", city: "Denver", state: "CO", zip: "80202", dateOfBirth: "1993-05-11" },
    { customerId: cust(10), firstName: "Jamal", lastName: "Washington", email: "jamal.washington@example.com", phone: "(212) 555-0109", addressLine: "5 Hudson Yards", city: "New York", state: "NY", zip: "10001", dateOfBirth: "1986-08-02" },
  ];
  await db.insert(customersTable).values(customers);

  // status mix across the policy lifecycle
  const policies = [
    { policyNumber: pol(1), customerId: cust(1), effectiveDate: "2025-08-01", expiryDate: "2026-08-01", premiumAmount: "1240", deductible: "500", status: "Issued", vehicleMake: "Toyota", vehicleModel: "Camry", vehicleYear: 2022, vehicleVin: "4T1BF1FK7CU000001", coverageType: "Comprehensive", coverageLimit: "50000", underwritingNotes: "Clean driving record." },
    { policyNumber: pol(2), customerId: cust(2), effectiveDate: "2025-06-15", expiryDate: "2026-06-15", premiumAmount: "1580", deductible: "1000", status: "Active", vehicleMake: "Tesla", vehicleModel: "Model 3", vehicleYear: 2023, vehicleVin: "5YJ3E1EA7KF000002", coverageType: "Collision", coverageLimit: "75000", underwritingNotes: "EV discount applied." },
    { policyNumber: pol(3), customerId: cust(3), effectiveDate: "2025-09-10", expiryDate: "2026-09-10", premiumAmount: "990", deductible: "500", status: "Issued", vehicleMake: "Honda", vehicleModel: "Civic", vehicleYear: 2021, vehicleVin: "2HGFC2F50MH000003", coverageType: "Liability", coverageLimit: "30000", underwritingNotes: null },
    { policyNumber: pol(4), customerId: cust(4), effectiveDate: "2026-01-05", expiryDate: "2027-01-05", premiumAmount: "0", deductible: "750", status: "Quoted", vehicleMake: "Subaru", vehicleModel: "Outback", vehicleYear: 2024, vehicleVin: "4S4BTANC1P3000004", coverageType: "Comprehensive", coverageLimit: "60000", underwritingNotes: "Awaiting payment to bind." },
    { policyNumber: pol(5), customerId: cust(5), effectiveDate: "2026-02-20", expiryDate: "2027-02-20", premiumAmount: "0", deductible: "500", status: "Draft", vehicleMake: "Ford", vehicleModel: "Escape", vehicleYear: 2020, vehicleVin: "1FMCU0GD7LU000005", coverageType: "Collision", coverageLimit: "40000", underwritingNotes: "New submission." },
    { policyNumber: pol(6), customerId: cust(6), effectiveDate: "2025-05-01", expiryDate: "2026-05-01", premiumAmount: "1820", deductible: "1000", status: "Active", vehicleMake: "Chevrolet", vehicleModel: "Silverado", vehicleYear: 2022, vehicleVin: "3GCUYDED7NG000006", coverageType: "Comprehensive", coverageLimit: "80000", underwritingNotes: "Commercial use rider." },
    { policyNumber: pol(7), customerId: cust(7), effectiveDate: "2024-07-01", expiryDate: "2025-07-01", premiumAmount: "1130", deductible: "500", status: "Expired", vehicleMake: "Nissan", vehicleModel: "Altima", vehicleYear: 2019, vehicleVin: "1N4BL4BV8KC000007", coverageType: "Liability", coverageLimit: "30000", underwritingNotes: "Lapsed - pending renewal." },
    { policyNumber: pol(8), customerId: cust(8), effectiveDate: "2025-10-12", expiryDate: "2026-10-12", premiumAmount: "1390", deductible: "750", status: "Bound", vehicleMake: "Jeep", vehicleModel: "Grand Cherokee", vehicleYear: 2023, vehicleVin: "1C4RJFBG5PC000008", coverageType: "Comprehensive", coverageLimit: "65000", underwritingNotes: "Bound, ready to issue." },
    { policyNumber: pol(9), customerId: cust(9), effectiveDate: "2025-03-18", expiryDate: "2026-03-18", premiumAmount: "1010", deductible: "500", status: "Cancelled", vehicleMake: "Mazda", vehicleModel: "CX-5", vehicleYear: 2021, vehicleVin: "JM3KFBCM7M0000009", coverageType: "Collision", coverageLimit: "45000", underwritingNotes: "Cancelled at insured request." },
    { policyNumber: pol(10), customerId: cust(10), effectiveDate: "2025-11-01", expiryDate: "2026-11-01", premiumAmount: "1675", deductible: "1000", status: "Renewed", vehicleMake: "BMW", vehicleModel: "330i", vehicleYear: 2022, vehicleVin: "WBA5R1C09NF000010", coverageType: "Comprehensive", coverageLimit: "70000", underwritingNotes: "Renewed with loyalty discount." },
  ];
  await db.insert(policiesTable).values(policies);

  // claims only against active/issued/renewed/expired policies; varied statuses
  const claims = [
    { claimNumber: clm(1), policyNumber: pol(1), customerId: cust(1), incidentDate: "2025-10-02", reportedDate: "2025-10-03", lossType: "Collision", lossDescription: "Rear-ended at a stoplight on Beacon St.", claimAmount: "4200", reserveAmount: "3500", paidAmount: "0", adjuster: "Dana Whitfield", status: "Open" },
    { claimNumber: clm(2), policyNumber: pol(2), customerId: cust(2), incidentDate: "2025-09-20", reportedDate: "2025-09-21", lossType: "Theft", lossDescription: "Catalytic converter stolen overnight.", claimAmount: "1800", reserveAmount: "1800", paidAmount: "1800", adjuster: "Marcus Lee", status: "Closed" },
    { claimNumber: clm(3), policyNumber: pol(3), customerId: cust(3), incidentDate: "2026-01-15", reportedDate: "2026-01-16", lossType: "Glass", lossDescription: "Windshield cracked by road debris.", claimAmount: "650", reserveAmount: "0", paidAmount: "0", adjuster: null, status: "New" },
    { claimNumber: clm(4), policyNumber: pol(6), customerId: cust(6), incidentDate: "2025-12-01", reportedDate: "2025-12-02", lossType: "Collision", lossDescription: "Multi-vehicle accident on I-35.", claimAmount: "32000", reserveAmount: "28000", paidAmount: "0", adjuster: "Sofia Castillo", status: "Investigating" },
    { claimNumber: clm(5), policyNumber: pol(2), customerId: cust(2), incidentDate: "2026-02-10", reportedDate: "2026-02-10", lossType: "Vandalism", lossDescription: "Keyed door panels in parking garage.", claimAmount: "1200", reserveAmount: "1200", paidAmount: "600", adjuster: "Marcus Lee", status: "Payment Issued" },
    { claimNumber: clm(6), policyNumber: pol(1), customerId: cust(1), incidentDate: "2025-11-22", reportedDate: "2025-11-23", lossType: "Weather", lossDescription: "Hail damage to hood and roof.", claimAmount: "3100", reserveAmount: "3100", paidAmount: "0", adjuster: "Dana Whitfield", status: "Open" },
    { claimNumber: clm(7), policyNumber: pol(10), customerId: cust(10), incidentDate: "2026-01-28", reportedDate: "2026-01-29", lossType: "Collision", lossDescription: "Minor fender bender while parking.", claimAmount: "2400", reserveAmount: "2000", paidAmount: "0", adjuster: "Dana Whitfield", status: "Investigating" },
    { claimNumber: clm(8), policyNumber: pol(6), customerId: cust(6), incidentDate: "2025-08-14", reportedDate: "2025-08-15", lossType: "Liability", lossDescription: "Property damage to a fence.", claimAmount: "5400", reserveAmount: "5400", paidAmount: "5400", adjuster: "Sofia Castillo", status: "Closed" },
    { claimNumber: clm(9), policyNumber: pol(7), customerId: cust(7), incidentDate: "2025-02-09", reportedDate: "2025-02-10", lossType: "Theft", lossDescription: "Vehicle broken into; electronics stolen.", claimAmount: "900", reserveAmount: "0", paidAmount: "0", adjuster: "Priya Raman", status: "New" },
    { claimNumber: clm(10), policyNumber: pol(10), customerId: cust(10), incidentDate: "2026-02-25", reportedDate: "2026-02-26", lossType: "Collision", lossDescription: "Side-swiped on the highway merge.", claimAmount: "7800", reserveAmount: "6500", paidAmount: "0", adjuster: "Tom Becker", status: "Open" },
  ];
  await db.insert(claimsTable).values(claims);

  await db.insert(claimNotesTable).values([
    { claimNumber: clm(1), author: "Dana Whitfield", text: "FNOL recorded. Photos requested from insured." },
    { claimNumber: clm(1), author: "Dana Whitfield", text: "Estimate received from body shop; reserve set." },
    { claimNumber: clm(4), author: "Sofia Castillo", text: "Police report ordered. Possible SIU referral due to severity." },
    { claimNumber: clm(5), author: "Marcus Lee", text: "Partial payment issued; final invoice pending." },
    { claimNumber: clm(2), author: "Marcus Lee", text: "Claim settled and closed." },
  ]);

  await db.insert(claimDocumentsTable).values([
    { claimNumber: clm(1), name: "accident-photos.pdf", docType: "Photos" },
    { claimNumber: clm(1), name: "repair-estimate.pdf", docType: "Estimate" },
    { claimNumber: clm(4), name: "police-report.pdf", docType: "Police Report" },
    { claimNumber: clm(2), name: "settlement-letter.pdf", docType: "Settlement" },
  ]);

  console.log("Seed complete:");
  console.log(`  ${adjusters.length} adjusters`);
  console.log(`  ${customers.length} customers`);
  console.log(`  ${policies.length} policies`);
  console.log(`  ${claims.length} claims`);
}

seed()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error(err);
    await pool.end();
    process.exit(1);
  });
