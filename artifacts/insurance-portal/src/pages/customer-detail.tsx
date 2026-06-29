import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useGetCustomer, useUpdateCustomer, getGetCustomerQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Pencil, User, FileText, ShieldAlert } from "lucide-react";

function statusClasses(status: string): string {
  const s = status.toLowerCase();
  if (["active", "issued", "approved", "paid", "renewed", "bound"].includes(s)) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (["draft", "quoted", "open", "in review", "pending documents", "pending", "under review"].includes(s)) return "bg-amber-100 text-amber-800 border-amber-200";
  if (["cancelled", "canceled", "denied", "expired", "closed", "rejected"].includes(s)) return "bg-rose-100 text-rose-800 border-rose-200";
  return "bg-slate-100 text-slate-800 border-slate-200";
}

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  addressLine: "",
  city: "",
  state: "",
  zip: "",
  dateOfBirth: "",
};

export default function CustomerDetail() {
  const params = useParams();
  const customerId = params.customerId as string;
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: customer, isLoading } = useGetCustomer(customerId);
  const updateCustomer = useUpdateCustomer();

  useEffect(() => {
    if (customer) {
      setForm({
        firstName: customer.firstName ?? "",
        lastName: customer.lastName ?? "",
        email: customer.email ?? "",
        phone: customer.phone ?? "",
        addressLine: customer.addressLine ?? "",
        city: customer.city ?? "",
        state: customer.state ?? "",
        zip: customer.zip ?? "",
        dateOfBirth: customer.dateOfBirth ?? "",
      });
    }
  }, [customer]);

  const setField = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleUpdate = () => {
    updateCustomer.mutate(
      {
        customerId,
        data: {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          addressLine: form.addressLine || undefined,
          city: form.city,
          state: form.state,
          zip: form.zip || undefined,
          dateOfBirth: form.dateOfBirth || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(customerId) });
          toast({ title: "Customer updated" });
          setOpen(false);
        },
        onError: (err) => {
          toast({ variant: "destructive", title: "Failed to update customer", description: (err as { data?: { error?: string } })?.data?.error ?? err.message });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-40" />
        <Skeleton className="h-60" />
      </div>
    );
  }

  if (!customer) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><User /></EmptyMedia>
          <EmptyTitle>Customer not found</EmptyTitle>
          <EmptyDescription>The requested customer could not be located.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => navigate("/customers")}><ArrowLeft className="h-4 w-4" /></Button>
          <h1 className="text-3xl font-bold tracking-tight">{customer.firstName} {customer.lastName}</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline"><Pencil className="h-4 w-4" /> Edit</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Customer</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">First Name</Label>
                <Input id="firstName" value={form.firstName} onChange={setField("firstName")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Last Name</Label>
                <Input id="lastName" value={form.lastName} onChange={setField("lastName")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={form.email} onChange={setField("email")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" value={form.phone} onChange={setField("phone")} />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label htmlFor="addressLine">Address</Label>
                <Input id="addressLine" value={form.addressLine} onChange={setField("addressLine")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="city">City</Label>
                <Input id="city" value={form.city} onChange={setField("city")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="state">State</Label>
                <Input id="state" value={form.state} onChange={setField("state")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="zip">Zip</Label>
                <Input id="zip" value={form.zip} onChange={setField("zip")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dateOfBirth">Date of Birth</Label>
                <Input id="dateOfBirth" type="date" value={form.dateOfBirth} onChange={setField("dateOfBirth")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleUpdate} disabled={updateCustomer.isPending}>
                {updateCustomer.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
            <div><div className="text-muted-foreground">Customer ID</div><div className="font-mono">{customer.customerId}</div></div>
            <div><div className="text-muted-foreground">Email</div><div className="font-medium">{customer.email}</div></div>
            <div><div className="text-muted-foreground">Phone</div><div className="font-medium">{customer.phone}</div></div>
            <div><div className="text-muted-foreground">Date of Birth</div><div className="font-medium">{customer.dateOfBirth ?? "—"}</div></div>
            <div className="col-span-2"><div className="text-muted-foreground">Address</div><div className="font-medium">{customer.addressLine ?? "—"}</div></div>
            <div><div className="text-muted-foreground">City</div><div className="font-medium">{customer.city}</div></div>
            <div><div className="text-muted-foreground">State / Zip</div><div className="font-medium">{customer.state} {customer.zip ?? ""}</div></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Policies</CardTitle>
        </CardHeader>
        <CardContent>
          {customer.policies && customer.policies.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Policy #</TableHead>
                  <TableHead>Line</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Premium</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customer.policies.map((p) => (
                  <TableRow key={p.policyNumber} className="cursor-pointer" onClick={() => navigate(`/policies/${p.policyNumber}`)}>
                    <TableCell className="font-mono text-xs">{p.policyNumber}</TableCell>
                    <TableCell>{p.lineOfBusiness}</TableCell>
                    <TableCell>{[p.vehicleYear, p.vehicleMake, p.vehicleModel].filter(Boolean).join(" ") || "—"}</TableCell>
                    <TableCell><Badge variant="outline" className={statusClasses(p.status)}>{p.status}</Badge></TableCell>
                    <TableCell className="text-right">${p.premiumAmount.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground">No policies for this customer.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5" /> Claims</CardTitle>
        </CardHeader>
        <CardContent>
          {customer.claims && customer.claims.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Claim #</TableHead>
                  <TableHead>Policy #</TableHead>
                  <TableHead>Loss Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customer.claims.map((c) => (
                  <TableRow key={c.claimNumber} className="cursor-pointer" onClick={() => navigate(`/claims/${c.claimNumber}`)}>
                    <TableCell className="font-mono text-xs">{c.claimNumber}</TableCell>
                    <TableCell className="font-mono text-xs">{c.policyNumber}</TableCell>
                    <TableCell>{c.lossType}</TableCell>
                    <TableCell><Badge variant="outline" className={statusClasses(c.status)}>{c.status}</Badge></TableCell>
                    <TableCell className="text-right">${c.claimAmount.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground">No claims for this customer.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
