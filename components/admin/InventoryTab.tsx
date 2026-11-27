"use client";

import React from "react";
import { motion } from "framer-motion";
import { ToggleLeft, ToggleRight } from "lucide-react";
import { ALL_PRODUCTS } from "@/lib/constants";
import { ProductStockMap } from "@/context/CartContext";

interface InventoryTabProps {
  productStock: ProductStockMap;
  onToggleStock: (productId: string) => void;
}

export function InventoryTab({
  productStock,
  onToggleStock,
}: InventoryTabProps) {
  return (
    <motion.div
      key="inventory"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {ALL_PRODUCTS.map((product) => {
          const inStock = productStock[product.id] !== false;
          return (
            <div
              key={product.id}
              className={`rounded-2xl border p-4 transition-all ${
                inStock
                  ? "bg-[#1A1612]/60 border-[#F7F1E5]/8 hover:border-[#D9A441]/20"
                  : "bg-red-950/20 border-red-500/15 opacity-60"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-mono text-[#B06A2C] uppercase tracking-widest mb-0.5">
                    {product.category}
                  </p>
                  <h3 className="text-sm font-serif font-bold text-[#F7F1E5] truncate">
                    {product.name}
                  </h3>
                  <p className="text-xs font-mono text-[#D9A441] mt-1">
                    {product.price}
                  </p>
                </div>

                <button
                  onClick={() => onToggleStock(product.id)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono border transition-all ${
                    inStock
                      ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                      : "bg-red-500/10 border-red-500/25 text-red-400"
                  }`}
                  aria-label={`Toggle stock for ${product.name}`}
                >
                  {inStock ? (
                    <ToggleRight className="w-4 h-4" />
                  ) : (
                    <ToggleLeft className="w-4 h-4" />
                  )}
                  {inStock ? "In Stock" : "Sold Out"}
                </button>
              </div>

              <p className="text-[11px] text-[#F7F1E5]/35 mt-2 line-clamp-2 leading-relaxed">
                {product.description}
              </p>

              <div className="flex items-center gap-3 mt-3 pt-3 border-t border-[#F7F1E5]/5 text-[10px] font-mono text-[#F7F1E5]/30">
                <span>{product.prepTime}</span>
                <span>·</span>
                <span>{product.calories}</span>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
