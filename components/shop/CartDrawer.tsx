"use client";

import React from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  ArrowRight,
  Check,
  User,
  Phone,
  Mail,
  Clock,
  CreditCard,
  DollarSign,
} from "lucide-react";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { CartItem, BakeryOrder, CustomerDetails } from "@/context/CartContext";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  totalCartCount: number;
  subtotal: string;
  updateQuantity: (productId: string, delta: number) => void;
  isCheckoutStep: boolean;
  setIsCheckoutStep: (val: boolean) => void;
  activeOrder: BakeryOrder | null;
  customer: CustomerDetails;
  setCustomer: React.Dispatch<React.SetStateAction<CustomerDetails>>;
  paymentMethod: "bkash" | "sslcommerz" | "nagad" | "cash_on_pickup";
  setPaymentMethod: (
    val: "bkash" | "sslcommerz" | "nagad" | "cash_on_pickup"
  ) => void;
  isInitiatingPayment: boolean;
  checkoutError: string | null;
  onSubmitReservation: (e: React.FormEvent) => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  totalCartCount,
  subtotal,
  updateQuantity,
  isCheckoutStep,
  setIsCheckoutStep,
  activeOrder,
  customer,
  setCustomer,
  paymentMethod,
  setPaymentMethod,
  isInitiatingPayment,
  checkoutError,
  onSubmitReservation,
}: CartDrawerProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reservation Basket"
          className="fixed inset-0 z-[10000] bg-[#221B12]/75 backdrop-blur-md flex justify-end"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: "0%" }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#221B12] text-[#F7F1E5] border-l border-[#F7F1E5]/15 h-full p-6 md:p-8 flex flex-col justify-between overflow-y-auto"
          >
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-6 border-b border-[#F7F1E5]/15">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#D9A441]" />
                  <h3 className="text-xl font-serif font-bold text-[#F7F1E5]">
                    {activeOrder
                      ? "Reservation Receipt"
                      : isCheckoutStep
                      ? "Customer Reservation"
                      : `Reservation Basket (${totalCartCount})`}
                  </h3>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-full text-[#F7F1E5]/60 hover:text-[#D9A441]"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 1. Order Confirmation Receipt */}
              {activeOrder ? (
                <div className="py-8 space-y-6">
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40">
                      <Check className="w-8 h-8" />
                    </div>
                    <h4 className="text-2xl font-serif font-bold text-[#F7F1E5]">
                      Reservation Confirmed!
                    </h4>
                    <p className="text-[#D9A441] font-mono text-sm font-bold">
                      Receipt ID: {activeOrder.orderId}
                    </p>
                    <p className="text-[#F7F1E5]/70 text-xs">
                      Your fresh bakery batch is locked in for morning hearth
                      pickup.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F7F1E5]/05 border border-[#F7F1E5]/15 space-y-3 text-xs font-mono">
                    <div className="flex justify-between text-[#F7F1E5]">
                      <span>Customer Name:</span>
                      <span className="font-bold text-[#D9A441]">
                        {activeOrder.customer.name}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#F7F1E5]">
                      <span>Phone Contact:</span>
                      <span className="text-[#F7F1E5]">
                        {activeOrder.customer.phone}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#F7F1E5]">
                      <span>Est. Pickup:</span>
                      <span className="text-[#D9A441]">
                        {activeOrder.customer.pickupTime}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#F7F1E5] border-t border-[#F7F1E5]/10 pt-2">
                      <span>Payment Method:</span>
                      <span className="font-bold text-[#D9A441] uppercase">
                        {activeOrder.paymentMethod}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#F7F1E5]">
                      <span>Payment Status:</span>
                      <span className="text-emerald-400 font-bold">
                        {activeOrder.paymentStatus}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#F7F1E5]">
                      <span>Trx ID:</span>
                      <span className="text-[#D9A441]">
                        {activeOrder.transactionId}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#F7F1E5]/15 pt-4">
                    <h5 className="text-xs font-mono text-[#D9A441] uppercase tracking-wider">
                      Reserved Items
                    </h5>
                    {activeOrder.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between text-xs text-[#F7F1E5]"
                      >
                        <span>
                          {item.quantity}x {item.product.name}
                        </span>
                        <span className="font-mono text-[#D9A441]">
                          {item.product.price}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : isCheckoutStep ? (
                /* 2. Customer Checkout Form */
                <form onSubmit={onSubmitReservation} className="py-6 space-y-4">
                  <div>
                    <label className="text-xs font-mono text-[#D9A441] uppercase block mb-1">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#F7F1E5]/40 absolute left-3.5 top-3.5" />
                      <input
                        type="text"
                        required
                        value={customer.name}
                        onChange={(e) =>
                          setCustomer({ ...customer, name: e.target.value })
                        }
                        placeholder="e.g. Eleanor Vance"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F1E5]/10 border border-[#F7F1E5]/20 text-[#F7F1E5] placeholder-[#F7F1E5]/40 text-xs focus:outline-none focus:border-[#D9A441]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-mono text-[#D9A441] uppercase block mb-1">
                      Phone Number *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#F7F1E5]/40 absolute left-3.5 top-3.5" />
                      <input
                        type="tel"
                        required
                        value={customer.phone}
                        onChange={(e) =>
                          setCustomer({ ...customer, phone: e.target.value })
                        }
                        placeholder="+880 1711 000000"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F1E5]/10 border border-[#F7F1E5]/20 text-[#F7F1E5] placeholder-[#F7F1E5]/40 text-xs focus:outline-none focus:border-[#D9A441]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-mono text-[#D9A441] uppercase block mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#F7F1E5]/40 absolute left-3.5 top-3.5" />
                      <input
                        type="email"
                        value={customer.email}
                        onChange={(e) =>
                          setCustomer({ ...customer, email: e.target.value })
                        }
                        placeholder="eleanor@lamiette.com"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F1E5]/10 border border-[#F7F1E5]/20 text-[#F7F1E5] placeholder-[#F7F1E5]/40 text-xs focus:outline-none focus:border-[#D9A441]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-mono text-[#D9A441] uppercase block mb-1">
                      Preferred Pickup Window
                    </label>
                    <div className="relative">
                      <Clock className="w-4 h-4 text-[#F7F1E5]/40 absolute left-3.5 top-3.5" />
                      <select
                        value={customer.pickupTime}
                        onChange={(e) =>
                          setCustomer({
                            ...customer,
                            pickupTime: e.target.value,
                          })
                        }
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#221B12] border border-[#F7F1E5]/20 text-[#F7F1E5] text-xs focus:outline-none focus:border-[#D9A441]"
                      >
                        <option value="07:30 AM">07:30 AM (Dawn Batch)</option>
                        <option value="08:30 AM">08:30 AM (Warm Loaves)</option>
                        <option value="11:30 AM">11:30 AM (Noon Oven)</option>
                        <option value="03:30 PM">
                          03:30 PM (Evening Batch)
                        </option>
                      </select>
                    </div>
                  </div>

                  {/* Payment Gateway Selection */}
                  <div className="space-y-2 pt-2 border-t border-[#F7F1E5]/15">
                    <label className="text-xs font-mono text-[#D9A441] uppercase block">
                      Select Payment Method *
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {/* bKash */}
                      <div
                        onClick={() => setPaymentMethod("bkash")}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          paymentMethod === "bkash"
                            ? "bg-[#D12053]/20 border-[#E2136E] text-white"
                            : "bg-[#F7F1E5]/05 border-[#F7F1E5]/15 text-[#F7F1E5]/70 hover:border-[#D9A441]/40"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#E2136E] text-white flex items-center justify-center font-bold text-xs">
                            bK
                          </div>
                          <div>
                            <p className="text-xs font-bold">
                              bKash Direct Gateway
                            </p>
                            <p className="text-[10px] text-[#F7F1E5]/50">
                              Instant merchant checkout
                            </p>
                          </div>
                        </div>
                        {paymentMethod === "bkash" && (
                          <Check className="w-4 h-4 text-[#E2136E]" />
                        )}
                      </div>

                      {/* SSLCommerz Cards / Nagad */}
                      <div
                        onClick={() => setPaymentMethod("sslcommerz")}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          paymentMethod === "sslcommerz"
                            ? "bg-amber-500/20 border-[#D9A441] text-white"
                            : "bg-[#F7F1E5]/05 border-[#F7F1E5]/15 text-[#F7F1E5]/70 hover:border-[#D9A441]/40"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#1B2A4A] text-[#D9A441] flex items-center justify-center font-bold text-xs">
                            <CreditCard className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold">
                              Cards / Nagad / Banking (SSL)
                            </p>
                            <p className="text-[10px] text-[#F7F1E5]/50">
                              Visa, Mastercard, Nagad, Rocket
                            </p>
                          </div>
                        </div>
                        {paymentMethod === "sslcommerz" && (
                          <Check className="w-4 h-4 text-[#D9A441]" />
                        )}
                      </div>

                      {/* Cash on Pickup */}
                      <div
                        onClick={() => setPaymentMethod("cash_on_pickup")}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          paymentMethod === "cash_on_pickup"
                            ? "bg-emerald-500/20 border-emerald-500 text-white"
                            : "bg-[#F7F1E5]/05 border-[#F7F1E5]/15 text-[#F7F1E5]/70 hover:border-[#D9A441]/40"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                            <DollarSign className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold">
                              Pay Cash at Hearth Pickup
                            </p>
                            <p className="text-[10px] text-[#F7F1E5]/50">
                              Pay when picking up fresh batch
                            </p>
                          </div>
                        </div>
                        {paymentMethod === "cash_on_pickup" && (
                          <Check className="w-4 h-4 text-emerald-400" />
                        )}
                      </div>
                    </div>
                  </div>

                  {checkoutError && (
                    <div
                      role="alert"
                      className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3"
                    >
                      {checkoutError}
                    </div>
                  )}

                  <div className="pt-4 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setIsCheckoutStep(false)}
                      className="px-4 py-3 rounded-full border border-[#F7F1E5]/30 text-xs font-mono text-[#F7F1E5]"
                    >
                      Back
                    </button>
                    <MagneticButton
                      variant="primary"
                      type="submit"
                      className="w-full"
                      disabled={isInitiatingPayment}
                    >
                      <span>
                        {isInitiatingPayment
                          ? "Connecting Gateway..."
                          : paymentMethod === "cash_on_pickup"
                          ? `Confirm Reservation (৳${subtotal})`
                          : `Pay ৳${subtotal} via ${paymentMethod.toUpperCase()}`}
                      </span>
                    </MagneticButton>
                  </div>
                </form>
              ) : cartItems.length === 0 ? (
                /* 3. Empty Basket */
                <div className="py-20 text-center text-[#F7F1E5]/50 space-y-2">
                  <ShoppingBag className="w-12 h-12 mx-auto text-[#F7F1E5]/30" />
                  <p>Your basket is currently empty.</p>
                </div>
              ) : (
                /* 4. Cart Items List */
                <div className="py-6 space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                  {cartItems.map((item) => (
                    <div
                      key={item.product.id}
                      className="p-4 rounded-2xl bg-[#F7F1E5]/05 border border-[#F7F1E5]/15 flex items-center justify-between gap-4"
                    >
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-[#F7F1E5]/10">
                        <Image
                          src={item.product.image}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                        />
                      </div>

                      <div className="flex-1">
                        <h4 className="text-sm font-serif font-bold text-[#F7F1E5]">
                          {item.product.name}
                        </h4>
                        <span className="text-xs font-serif font-bold text-[#D9A441]">
                          {item.product.price}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 bg-[#F7F1E5]/10 px-2 py-1 rounded-lg border border-[#F7F1E5]/15">
                        <button
                          onClick={() => updateQuantity(item.product.id, -1)}
                          className="text-[#F7F1E5]/70 hover:text-[#D9A441] p-1"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-mono font-bold text-[#D9A441]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product.id, 1)}
                          className="text-[#F7F1E5]/70 hover:text-[#D9A441] p-1"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            {activeOrder ? (
              <div className="pt-6 border-t border-[#F7F1E5]/15">
                <MagneticButton
                  variant="primary"
                  className="w-full"
                  onClick={onClose}
                >
                  <span>Done &amp; Close</span>
                </MagneticButton>
              </div>
            ) : (
              !isCheckoutStep &&
              cartItems.length > 0 && (
                <div className="pt-6 border-t border-[#F7F1E5]/15 space-y-4">
                  <div className="flex items-center justify-between text-[#F7F1E5]">
                    <span className="text-sm font-mono text-[#F7F1E5]/70">
                      Estimated Subtotal
                    </span>
                    <span className="text-2xl font-serif font-bold text-[#D9A441]">
                      ৳{subtotal}
                    </span>
                  </div>

                  <MagneticButton
                    variant="secondary"
                    className="w-full"
                    onClick={() => setIsCheckoutStep(true)}
                  >
                    <span>Proceed To Reservation Details</span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </MagneticButton>
                </div>
              )
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
