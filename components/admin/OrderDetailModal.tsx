"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight } from "lucide-react";
import { BakeryOrder, OrderStatus } from "@/context/CartContext";
import { STATUS_CONFIG, getNextStatus } from "@/components/admin/admin-config";

interface OrderDetailModalProps {
  order: BakeryOrder | null;
  onClose: () => void;
  onAdvanceStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

export function OrderDetailModal({
  order,
  onClose,
  onAdvanceStatus,
}: OrderDetailModalProps) {
  return (
    <AnimatePresence>
      {order && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${order.orderId} details`}
          className="fixed inset-0 z-[10000] bg-[#0F0D0A]/80 backdrop-blur-xl flex items-center justify-center p-4 md:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-lg rounded-3xl bg-[#1A1612] border border-[#F7F1E5]/10 p-6 md:p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-serif font-bold text-[#F7F1E5]">
                  Order #{order.orderId}
                </h2>
                <p className="text-[10px] font-mono text-[#F7F1E5]/30 mt-0.5">
                  Placed at {order.createdAt}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-full text-[#F7F1E5]/30 hover:text-[#F7F1E5]/60 transition-colors"
                aria-label="Close order details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const cfg = STATUS_CONFIG[order.status];
              return (
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono ${cfg.bg} ${cfg.color} ${cfg.border} border mb-5`}
                >
                  {cfg.icon}
                  {order.status}
                </div>
              );
            })()}

            <div className="rounded-2xl bg-[#F7F1E5]/3 border border-[#F7F1E5]/8 p-4 mb-5 space-y-2.5">
              <h3 className="text-[10px] font-mono text-[#D9A441] uppercase tracking-widest mb-2">
                Customer Details
              </h3>
              {[
                { label: "Name", value: order.customer.name },
                { label: "Phone", value: order.customer.phone },
                { label: "Email", value: order.customer.email || "—" },
                { label: "Pickup", value: order.customer.pickupTime },
                { label: "Notes", value: order.customer.notes || "—" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex justify-between text-xs font-mono"
                >
                  <span className="text-[#F7F1E5]/40">{row.label}</span>
                  <span className="text-[#F7F1E5]/80 text-right max-w-[60%] truncate">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 mb-5">
              <h3 className="text-[10px] font-mono text-[#D9A441] uppercase tracking-widest">
                Items
              </h3>
              {order.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl bg-[#F7F1E5]/3 border border-[#F7F1E5]/6 p-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-serif font-bold text-[#F7F1E5] truncate">
                      {item.product.name}
                    </p>
                    <p className="text-[10px] font-mono text-[#F7F1E5]/30">
                      {item.product.category} · {item.product.calories}
                    </p>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p className="text-xs font-mono text-[#D9A441]">
                      {item.quantity}x {item.product.price}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#F7F1E5]/8">
              <span className="text-xs font-mono text-[#F7F1E5]/40">
                Order Total
              </span>
              <span className="text-xl font-serif font-bold text-[#D9A441]">
                ৳{order.subtotal}
              </span>
            </div>

            {(() => {
              const next = getNextStatus(order.status);
              if (!next) return null;
              return (
                <button
                  onClick={() => onAdvanceStatus(order.orderId, next)}
                  className="w-full mt-5 py-3.5 rounded-xl bg-gradient-to-r from-[#D9A441] to-[#B06A2C] text-[#0F0D0A] text-sm font-bold tracking-wide hover:shadow-lg hover:shadow-[#D9A441]/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <ArrowRight className="w-4 h-4" />
                  Move to {next}
                </button>
              );
            })()}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
