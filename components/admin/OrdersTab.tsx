"use client";

import React from "react";
import { motion } from "framer-motion";
import { Search, Download, ShoppingBag, Eye, ArrowRight, Trash2 } from "lucide-react";
import { BakeryOrder, OrderStatus } from "@/context/CartContext";
import {
  STATUS_PIPELINE,
  STATUS_CONFIG,
  getNextStatus,
  exportOrdersCsv,
} from "@/components/admin/admin-config";

interface OrdersTabProps {
  orders: BakeryOrder[];
  filteredOrders: BakeryOrder[];
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  statusFilter: OrderStatus | "All";
  setStatusFilter: (val: OrderStatus | "All") => void;
  deleteConfirm: string | null;
  setDeleteConfirm: (val: string | null) => void;
  onSelectOrder: (order: BakeryOrder) => void;
  onAdvanceStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
}

export function OrdersTab({
  orders,
  filteredOrders,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  deleteConfirm,
  setDeleteConfirm,
  onSelectOrder,
  onAdvanceStatus,
  onDeleteOrder,
}: OrdersTabProps) {
  return (
    <motion.div
      key="orders"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#F7F1E5]/30 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, name, or phone..."
            aria-label="Search orders"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F1E5]/5 border border-[#F7F1E5]/10 text-[#F7F1E5] placeholder-[#F7F1E5]/25 text-xs font-mono focus:outline-none focus:border-[#D9A441]/50 transition-colors"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
          {(["All", ...STATUS_PIPELINE] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-lg text-[10px] font-mono tracking-wide whitespace-nowrap transition-all border ${
                statusFilter === s
                  ? "bg-[#D9A441]/15 border-[#D9A441]/40 text-[#D9A441]"
                  : "bg-[#F7F1E5]/3 border-[#F7F1E5]/8 text-[#F7F1E5]/40 hover:text-[#F7F1E5]/60"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          onClick={() => exportOrdersCsv(orders)}
          disabled={orders.length === 0}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F7F1E5]/5 border border-[#F7F1E5]/10 text-xs font-mono text-[#F7F1E5]/50 hover:text-[#D9A441] hover:border-[#D9A441]/30 transition-colors disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-20">
          <ShoppingBag className="w-12 h-12 mx-auto text-[#F7F1E5]/10 mb-3" />
          <p className="text-[#F7F1E5]/30 text-sm font-mono">
            {orders.length === 0
              ? "No orders yet. Waiting for customers..."
              : "No orders match your filters."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredOrders.map((order) => {
            const cfg = STATUS_CONFIG[order.status];
            const nextStatus = getNextStatus(order.status);
            return (
              <motion.div
                layout
                key={order.orderId}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`rounded-2xl bg-[#1A1612]/60 border ${cfg.border} p-4 md:p-5 group hover:bg-[#1A1612]/80 transition-colors`}
              >
                <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-5">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-mono font-bold text-[#D9A441]">
                        #{order.orderId}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono ${cfg.bg} ${cfg.color} ${cfg.border} border`}
                      >
                        {cfg.icon}
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#F7F1E5]/70 truncate">
                      <span className="font-semibold text-[#F7F1E5]/90">
                        {order.customer.name}
                      </span>
                      {" · "}
                      {order.customer.phone}
                      {" · "}
                      <span className="text-[#D9A441]/70">
                        Pickup: {order.customer.pickupTime}
                      </span>
                    </p>
                    <p className="text-[10px] font-mono text-[#F7F1E5]/30 mt-0.5">
                      {order.items.length} item
                      {order.items.length !== 1 ? "s" : ""} · ৳{order.subtotal}{" "}
                      · {order.createdAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onSelectOrder(order)}
                      className="p-2.5 rounded-xl bg-[#F7F1E5]/5 border border-[#F7F1E5]/8 text-[#F7F1E5]/40 hover:text-[#D9A441] hover:border-[#D9A441]/30 transition-colors"
                      aria-label={`View order ${order.orderId}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {nextStatus && (
                      <button
                        onClick={() => onAdvanceStatus(order.orderId, nextStatus)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D9A441]/10 border border-[#D9A441]/25 text-[10px] font-mono text-[#D9A441] hover:bg-[#D9A441]/20 transition-colors whitespace-nowrap"
                        aria-label={`Move to ${nextStatus}`}
                      >
                        <ArrowRight className="w-3 h-3" />
                        {nextStatus}
                      </button>
                    )}

                    {deleteConfirm === order.orderId ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            onDeleteOrder(order.orderId);
                            setDeleteConfirm(null);
                          }}
                          className="px-2.5 py-2 rounded-lg bg-red-500/15 border border-red-500/30 text-[10px] font-mono text-red-400 hover:bg-red-500/25 transition-colors"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="px-2 py-2 rounded-lg text-[10px] font-mono text-[#F7F1E5]/30 hover:text-[#F7F1E5]/60"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(order.orderId)}
                        className="p-2.5 rounded-xl bg-[#F7F1E5]/3 border border-[#F7F1E5]/6 text-[#F7F1E5]/20 hover:text-red-400 hover:border-red-500/20 hover:bg-red-500/5 transition-colors"
                        aria-label={`Delete order ${order.orderId}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
