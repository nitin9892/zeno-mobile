import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  MapPin,
  Receipt,
  RefreshCw,
  SearchCheck,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Truck,
  UserCog,
  Users,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";

const iconMap = {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  MapPin,
  Receipt,
  RefreshCw,
  SearchCheck,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Truck,
  UserCog,
  Users,
  Wallet,
  Wrench,
  Zap,
} as const;

export type NavIconName = keyof typeof iconMap;

export function NavIcon({
  name,
  className = "h-4 w-4",
}: {
  name: string;
  className?: string;
}) {
  const Icon = iconMap[name as NavIconName] ?? LayoutGrid;
  return <Icon className={className} aria-hidden="true" />;
}
