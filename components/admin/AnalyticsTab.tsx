"use client";

import React from "react";
import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { BakeryOrder } from "@/context/CartContext";
import { STATUS_PIPELINE, STATUS_CONFIG } from "@/components/admin/admin-config";

interface AnalyticsTabProps {
  orders: BakeryOrder[];
  categoryMap: Record<string, { revenue: number; count: number }>;
  maxRevenue: number;
}

const CATEGORY_COLORS: Record<string, string> = {
  Brownies: "bg-amber-400",
  Pastries: "bg-orange-400",
  Puddings: "bg-pink-400",
  Cakes: "bg-emerald-400",
  Cookies: "bg-sky-400",
};

export function AnalyticsTab({
  orders,
  categoryMap,
  maxRevenue,
}: AnalyticsTabProps) {
  return (
    <motion.div
      key="analytics"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      {orders.length === 0 ? (
        <div className="text-center py-20">
          <BarChart3 className="w-12 h-12 mx-auto text-[#F7F1E5]/10 mb-3" />
          <p className="text-[#F7F1E5]/30 text-sm font-mono">
            No data yet. Analytics will populate as orders come in.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#1A1612]/60 border border-[#F7F1E5]/6 p-5">
              <p className="text-[10px] font-mono text-[#F7F1E5]/35 uppercase tracking-widest mb-2">
                All-Time Revenue
              </p>
              <p className="text-3xl font-serif font-bold text-emerald-400">
                ৳
                {orders
                  .reduce((s, o) => s + parseFloat(o.subtotal), 0)
                  .toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#1A1612]/60 border border-[#F7F1E5]/6 p-5">
              <p className="text-[10px] font-mono text-[#F7F1E5]/35 uppercase tracking-widest mb-2">
                Total Orders
              </p>
              <p className="text-3xl font-serif font-bold text-sky-400">
                {orders.length}
              </p>
            </div>
            <div className="rounded-2xl bg-[#1A1612]/60 border border-[#F7F1E5]/6 p-5">
              <p className="text-[10px] font-mono text-[#F7F1E5]/35 uppercase tracking-widest mb-2">
                Total Items Sold
              </p>
              <p className="text-3xl font-serif font-bold text-violet-400">
                {orders.reduce(
                  (s, o) => s + o.items.reduce((x, i) => x + i.quantity, 0),
                  0
                )}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#1A1612]/60 border border-[#F7F1E5]/6 p-5 md:p-6">
            <h3 className="text-sm font-serif font-bold text-[#F7F1E5] mb-4">
              Revenue by Category
            </h3>
            <div className="space-y-4">
              {Object.entries(categoryMap).map(([category, data]) => {
                const pct = (data.revenue / maxRevenue) * 100;
                return (
                  <div key={category}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-mono text-[#F7F1E5]/60">
                        {category}
                      </span>
                      <span className="text-xs font-mono text-[#D9A441]">
                        ৳{data.revenue.toFixed(2)} · {data.count} sold
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#F7F1E5]/5 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{
                          duration: 0.8,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`h-full rounded-full ${
                          CATEGORY_COLORS[category] || "bg-[#D9A441]"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[#1A1612]/60 border border-[#F7F1E5]/6 p-5 md:p-6">
            <h3 className="text-sm font-serif font-bold text-[#F7F1E5] mb-4">
              Order Status Distribution
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {STATUS_PIPELINE.map((status) => {
                const count = orders.filter((o) => o.status === status).length;
                const cfg = STATUS_CONFIG[status];
                return (
                  <div
                    key={status}
                    className={`rounded-xl ${cfg.bg} border ${cfg.border} p-4 text-center`}
                  >
                    <div
                      className={`${cfg.color} flex items-center justify-center gap-1 mb-1`}
                    >
                      {cfg.icon}
                    </div>
                    <p
                      className={`text-2xl font-serif font-bold ${cfg.color}`}
                    >
                      {count}
                    </p>
                    <p className="text-[10px] font-mono text-[#F7F1E5]/30 mt-0.5">
                      {status}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
