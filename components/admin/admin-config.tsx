import React from "react";
import {
  Package,
  ChefHat,
  BarChart3,
  ShoppingBag,
  Flame,
  CheckCircle2,
  Timer,
} from "lucide-react";
import { BakeryOrder, OrderStatus } from "@/context/CartContext";

export const STATUS_PIPELINE: OrderStatus[] = [
  "Reserved",
  "In Oven",
  "Ready For Pickup",
  "Completed",
];

export const STATUS_CONFIG: Record<
  OrderStatus,
  { color: string; bg: string; border: string; icon: React.ReactNode }
> = {
  Reserved: {
    color: "text-amber-300",
    bg: "bg-amber-500/15",
    border: "border-amber-500/30",
    icon: <Timer className="w-3.5 h-3.5" />,
  },
  "In Oven": {
    color: "text-orange-400",
    bg: "bg-orange-500/15",
    border: "border-orange-500/30",
    icon: <Flame className="w-3.5 h-3.5" />,
  },
  "Ready For Pickup": {
    color: "text-emerald-400",
    bg: "bg-emerald-500/15",
    border: "border-emerald-500/30",
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  Completed: {
    color: "text-sky-400",
    bg: "bg-sky-500/15",
    border: "border-sky-500/30",
    icon: <Package className="w-3.5 h-3.5" />,
  },
};

export interface OvenBatch {
  id: string;
  label: string;
  time: string;
  description: string;
  active: boolean;
}

export const DEFAULT_BATCHES: OvenBatch[] = [
  {
    id: "dawn",
    label: "Dawn Batch",
    time: "07:30 AM",
    description: "Sourdough loaves, croissants, brioches",
    active: true,
  },
  {
    id: "warm",
    label: "Warm Loaves",
    time: "08:30 AM",
    description: "Baguettes, focaccia, tartlets",
    active: true,
  },
  {
    id: "noon",
    label: "Noon Oven",
    time: "11:30 AM",
    description: "Brownies, cheesecakes, cookies",
    active: true,
  },
  {
    id: "evening",
    label: "Evening Batch",
    time: "03:30 PM",
    description: "Pain au chocolat, seasonal pastries",
    active: false,
  },
];

export type AdminTab = "orders" | "inventory" | "oven" | "analytics";

export const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
  { id: "orders", label: "Orders", icon: <ShoppingBag className="w-4 h-4" /> },
  { id: "inventory", label: "Inventory", icon: <Package className="w-4 h-4" /> },
  { id: "oven", label: "Oven Schedule", icon: <ChefHat className="w-4 h-4" /> },
  { id: "analytics", label: "Analytics", icon: <BarChart3 className="w-4 h-4" /> },
];

export function getNextStatus(current: OrderStatus): OrderStatus | null {
  const idx = STATUS_PIPELINE.indexOf(current);
  return idx < STATUS_PIPELINE.length - 1 ? STATUS_PIPELINE[idx + 1] : null;
}

function csvCell(value: string): string {
  const sanitized = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

export function exportOrdersCsv(orders: BakeryOrder[]) {
  const header =
    "Order ID,Customer,Phone,Email,Pickup,Status,Subtotal,Items,Date\n";
  const rows = orders.map((o) => {
    const items = o.items
      .map((i) => `${i.quantity}x ${i.product.name}`)
      .join(" | ");
    return [
      csvCell(o.orderId),
      csvCell(o.customer.name),
      csvCell(o.customer.phone),
      csvCell(o.customer.email || ""),
      csvCell(o.customer.pickupTime),
      csvCell(o.status),
      csvCell(`৳${o.subtotal}`),
      csvCell(items),
      csvCell(o.createdAtISO || o.createdAt),
    ].join(",");
  });
  const csv = header + rows.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lamiette-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
