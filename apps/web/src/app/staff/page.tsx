import Link from "next/link";
import { Boxes, FileText, Receipt, ShoppingBag, Users } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle, buttonVariants } from "@platform/ui";

export default function StaffDashboardPage() {
  const actions = [
    { label: "New POS Sale", href: "/staff/sales", desc: "Bill serialized handsets or accessories", icon: Receipt },
    { label: "Branch Orders", href: "/staff/orders", desc: "Pickups, dispatch & repair handover", icon: ShoppingBag },
    { label: "Customers & Exchange", href: "/staff/customers", desc: "Customer lookup & buyback inspection", icon: Users },
    { label: "Branch Inventory", href: "/staff/inventory", desc: "Verify units, transfers & spare parts", icon: Boxes },
    { label: "Quotations & Intake", href: "/staff/quotations", desc: "Send repair/sales quotes & receive devices", icon: FileText },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Branch Staff Operations</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Mobile-first branch workspace. Role and branch scoping enforce access once Stage 2 Auth &amp; RLS connect.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.href}>
              <CardHeader>
                <Icon className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
                <CardTitle className="mt-2">{item.label}</CardTitle>
                <CardDescription>{item.desc}</CardDescription>
                <div className="pt-3">
                  <Link href={item.href} className={buttonVariants({ variant: "outline", size: "lg" })}>
                    Open Workspace
                  </Link>
                </div>
              </CardHeader>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
