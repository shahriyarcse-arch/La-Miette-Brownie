"use client";

import React from "react";
import { motion } from "framer-motion";
import { Flame, Clock } from "lucide-react";
import { BakeryOrder } from "@/context/CartContext";
import { OvenBatch, STATUS_CONFIG } from "@/components/admin/admin-config";

interface OvenScheduleTabProps {
  ovenBatches: OvenBatch[];
  orders: BakeryOrder[];
  onToggleBatch: (batchId: string) => void;
}

export function OvenScheduleTab({
  ovenBatches,
  orders,
  onToggleBatch,
}: OvenScheduleTabProps) {
  return (
    <motion.div
      key="oven"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      <div className="space-y-3">
        {ovenBatches.map((batch) => {
          const batchOrders = orders.filter(
            (o) =>
              o.customer.pickupTime === batch.time && o.status !== "Completed"
          );

          return (
            <div
              key={batch.id}
              className={`rounded-2xl border p-5 md:p-6 transition-all ${
                batch.active
                  ? "bg-[#1A1612]/60 border-orange-500/20"
                  : "bg-[#1A1612]/30 border-[#F7F1E5]/6 opacity-50"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      batch.active
                        ? "bg-orange-500/15 text-orange-400"
                        : "bg-[#F7F1E5]/5 text-[#F7F1E5]/20"
                    }`}
                  >
                    <Flame className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-serif font-bold text-[#F7F1E5]">
                      {batch.label}
                    </h3>
                    <p className="text-xs font-mono text-[#D9A441] mt-0.5">
                      {batch.time}
                    </p>
                    <p className="text-[11px] text-[#F7F1E5]/35 mt-1">
                      {batch.description}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => onToggleBatch(batch.id)}
                  className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-mono border transition-all ${
                    batch.active
                      ? "bg-orange-500/10 border-orange-500/25 text-orange-400 hover:bg-orange-500/20"
                      : "bg-[#F7F1E5]/3 border-[#F7F1E5]/8 text-[#F7F1E5]/30 hover:text-[#F7F1E5]/50"
                  }`}
                  aria-label={`Toggle ${batch.label}`}
                >
                  {batch.active ? (
                    <>
                      <Flame className="w-3.5 h-3.5" />
                      Active
                    </>
                  ) : (
                    <>
                      <Clock className="w-3.5 h-3.5" />
                      Inactive
                    </>
                  )}
                </button>
              </div>

              {batch.active && (
                <div className="mt-4 pt-4 border-t border-[#F7F1E5]/5">
                  <p className="text-[10px] font-mono text-[#F7F1E5]/25 uppercase tracking-widest mb-2">
                    Reservations for this batch
                  </p>
                  {batchOrders.length === 0 ? (
                    <p className="text-[11px] font-mono text-[#F7F1E5]/15">
                      No pending reservations
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {batchOrders.map((o) => (
                        <div
                          key={o.orderId}
                          className="flex items-center justify-between text-[11px] font-mono"
                        >
                          <span className="text-[#D9A441]">#{o.orderId}</span>
                          <span className="text-[#F7F1E5]/50 truncate mx-2">
                            {o.customer.name}
                          </span>
                          <span className={`${STATUS_CONFIG[o.status].color}`}>
                            {o.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
