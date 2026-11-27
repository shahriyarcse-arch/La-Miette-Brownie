"use client";

import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShoppingBag } from "lucide-react";
import { Product } from "@/lib/constants";
import { MagneticButton } from "@/components/ui/MagneticButton";

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  return (
    <AnimatePresence>
      {product && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          className="fixed inset-0 z-[10000] bg-[#221B12]/75 backdrop-blur-xl flex items-center justify-center p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-3xl bg-[#F7F1E5] text-[#221B12] border border-[#221B12]/20 overflow-hidden shadow-2xl p-6 md:p-8"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2.5 rounded-full bg-[#221B12] text-[#F7F1E5] hover:bg-[#B06A2C] transition-colors z-10"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="relative h-64 md:h-full w-full rounded-2xl overflow-hidden bg-[#221B12]/5 border border-[#221B12]/10">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover"
                />
              </div>

              <div className="space-y-4 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-mono text-[#B06A2C] font-semibold uppercase tracking-widest block mb-1">
                    {product.category}
                  </span>
                  <h3 className="text-2xl font-serif font-bold text-[#221B12]">
                    {product.name}
                  </h3>
                  <span className="text-xl font-serif font-bold text-[#B06A2C] block mt-2">
                    {product.price}
                  </span>

                  <p className="text-[#4A3F2E] text-xs mt-3 leading-relaxed">
                    {product.description}
                  </p>

                  <div className="mt-4 pt-4 border-t border-[#221B12]/15 space-y-2 text-xs text-[#4A3F2E] font-mono">
                    <p>
                      <strong className="text-[#B06A2C]">Rest Period:</strong>{" "}
                      {product.prepTime}
                    </p>
                    <p>
                      <strong className="text-[#B06A2C]">Pairing:</strong>{" "}
                      {product.pairing}
                    </p>
                    <p>
                      <strong className="text-[#B06A2C]">Calories:</strong>{" "}
                      {product.calories}
                    </p>
                  </div>
                </div>

                <div className="pt-4">
                  <MagneticButton
                    variant="primary"
                    className="w-full"
                    onClick={() => onAddToCart(product)}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add To Reservation Basket</span>
                  </MagneticButton>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
