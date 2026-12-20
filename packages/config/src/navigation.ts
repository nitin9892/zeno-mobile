export interface NavItem {
  label: string;
  href: string;
  iconName: string;
  badge?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const storefrontNavItems: NavItem[] = [
  { label: "Store", href: "/store", iconName: "Smartphone" },
  { label: "Today's Deals", href: "/deals", iconName: "Zap", badge: "Live" },
  { label: "Book Repair", href: "/repair", iconName: "Wrench" },
  { label: "Track Repair", href: "/track-repair", iconName: "SearchCheck" },
  { label: "Exchange", href: "/exchange", iconName: "RefreshCw" },
  { label: "About", href: "/about", iconName: "Building2" },
  { label: "Contact", href: "/contact", iconName: "MapPin" },
];

export const adminNavGroups: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", iconName: "LayoutDashboard" },
      { label: "Analytics", href: "/admin/analytics", iconName: "BarChart3" },
      { label: "Branches", href: "/admin/branches", iconName: "Building2" },
    ],
  },
  {
    title: "Commerce & Service",
    items: [
      { label: "Orders", href: "/admin/orders", iconName: "ShoppingBag" },
      { label: "Sales", href: "/admin/sales", iconName: "Receipt" },
      { label: "Repairs", href: "/admin/repairs", iconName: "Wrench" },
      { label: "Customers", href: "/admin/customers", iconName: "Users" },
      { label: "Daily Deals", href: "/admin/deals", iconName: "Zap" },
    ],
  },
  {
    title: "Catalogue & Stock",
    items: [
      { label: "Products", href: "/admin/products", iconName: "Smartphone" },
      { label: "Inventory", href: "/admin/inventory", iconName: "Boxes" },
      { label: "Transfers", href: "/admin/transfers", iconName: "ArrowLeftRight" },
      { label: "Purchases", href: "/admin/purchases", iconName: "Truck" },
    ],
  },
  {
    title: "Finance & Governance",
    items: [
      { label: "Payments", href: "/admin/payments", iconName: "CreditCard" },
      { label: "Expenses", href: "/admin/expenses", iconName: "Wallet" },
      { label: "Staff", href: "/admin/staff", iconName: "UserCog" },
      { label: "Audit Logs", href: "/admin/audit-logs", iconName: "ShieldCheck" },
      { label: "Settings", href: "/admin/settings", iconName: "Settings" },
    ],
  },
];

export const staffNavItems: NavItem[] = [
  { label: "Home", href: "/staff", iconName: "LayoutGrid" },
  { label: "Phones", href: "/staff/phones", iconName: "Smartphone" },
  { label: "POS Sales", href: "/staff/sales", iconName: "Receipt" },
  { label: "Orders", href: "/staff/orders", iconName: "ShoppingBag" },
  { label: "Customers", href: "/staff/customers", iconName: "Users" },
  { label: "Inventory", href: "/staff/inventory", iconName: "Boxes" },
  { label: "Repairs", href: "/staff/quotations", iconName: "FileText" },
];

export const technicianNavItems: NavItem[] = [
  { label: "Workbench", href: "/technician", iconName: "Wrench" },
  { label: "Assigned Jobs", href: "/technician/jobs", iconName: "ClipboardList" },
];
