"use client";

import { useState, useEffect, useRef } from "react";
import { createDatabaseOrder } from "@/lib/db-actions";
import { Product } from "@/lib/constants";
import { Preloader } from "@/components/layout/Preloader";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { SignatureCollection } from "@/components/sections/SignatureCollection";
import { FeaturedProducts } from "@/components/sections/FeaturedProducts";
import { ArtisanProcess } from "@/components/sections/ArtisanProcess";
import { Philosophy } from "@/components/sections/Philosophy";
import { WhyChooseUs } from "@/components/sections/WhyChooseUs";
import { FreshBake } from "@/components/sections/FreshBake";
import { ChefRecommendation } from "@/components/sections/ChefRecommendation";
import { SeasonalCollection } from "@/components/sections/SeasonalCollection";
import { Testimonials } from "@/components/sections/Testimonials";
import { FAQ } from "@/components/sections/FAQ";
import { InstagramGallery } from "@/components/sections/InstagramGallery";
import { Newsletter } from "@/components/sections/Newsletter";
import { VisitBakery } from "@/components/sections/VisitBakery";
import { ProductDetailModal } from "@/components/shop/ProductDetailModal";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { useCart, BakeryOrder, CustomerDetails } from "@/context/CartContext";

export default function Home() {
  const {
    cartItems,
    addToCart,
    updateQuantity,
    totalCartCount,
    calculateSubtotal,
    placeOrder,
  } = useCart();

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutStep, setIsCheckoutStep] = useState(false);
  const [activeOrder, setActiveOrder] = useState<BakeryOrder | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<
    "bkash" | "sslcommerz" | "nagad" | "cash_on_pickup"
  >("bkash");
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const pendingOrderIdRef = useRef<string | null>(null);

  const [customer, setCustomer] = useState<CustomerDetails>({
    name: "",
    phone: "",
    email: "",
    pickupTime: "08:30 AM",
    notes: "",
  });

  const [isPreloaderDone, setIsPreloaderDone] = useState(false);

  // Force scroll to top on reload for premium hero entrance experience
  useEffect(() => {
    if (typeof window !== "undefined") {
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
      if (!window.location.hash) {
        window.scrollTo(0, 0);
      }
    }
  }, []);

  // Guarantee clean zero scroll position after Preloader completes
  useEffect(() => {
    if (isPreloaderDone && typeof window !== "undefined" && !window.location.hash) {
      window.scrollTo(0, 0);
      const win = window as unknown as {
        __lenis?: {
          scrollTo: (
            target: number | string,
            opts?: { immediate?: boolean; force?: boolean }
          ) => void;
        };
      };
      if (win.__lenis) {
        win.__lenis.scrollTo(0, { immediate: true, force: true });
      }
    }
  }, [isPreloaderDone]);

  // Accessible Escape Key Handler (WCAG 2.2)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedProduct(null);
        setIsCartOpen(false);
        setIsCheckoutStep(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Listen for Sandbox Payment Gateway completion signal
  useEffect(() => {
    const handlePaymentMessage = async (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.data?.type !== "PAYMENT_SUCCESS"
      ) {
        return;
      }
      const { trx, orderId } = event.data;
      if (!orderId || orderId !== pendingOrderIdRef.current) return;
      pendingOrderIdRef.current = null;

      const updatedCustomer: CustomerDetails = {
        ...customer,
        paymentMethod,
        paymentStatus: "Paid",
        transactionId: trx,
      };
      const newOrder = placeOrder(updatedCustomer, orderId);
      setActiveOrder(newOrder);
      setIsCheckoutStep(false);
      setIsInitiatingPayment(false);

      // Persist to PostgreSQL Database
      await createDatabaseOrder({
        orderId: newOrder.orderId,
        subtotal: newOrder.subtotal,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        pickupTime: customer.pickupTime,
        notes: customer.notes,
        paymentMethod,
        paymentStatus: "Paid",
        transactionId: trx,
        items: cartItems.map((i) => ({
          productId: i.product.id,
          productName: i.product.name,
          price: i.product.price,
          quantity: i.quantity,
        })),
      });
    };
    window.addEventListener("message", handlePaymentMessage);
    return () => window.removeEventListener("message", handlePaymentMessage);
  }, [customer, paymentMethod, placeOrder, cartItems]);

  const handleReservationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer.name || !customer.phone || cartItems.length === 0) return;

    setCheckoutError(null);
    setIsInitiatingPayment(true);

    try {
      const res = await fetch("/api/checkout/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parseFloat(calculateSubtotal()),
          customerName: customer.name,
          customerPhone: customer.phone,
          customerEmail: customer.email,
          paymentMethod,
          itemsCount: totalCartCount,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success || !data.orderId) {
        setCheckoutError(
          data.message || "Payment initiation failed. Please try again."
        );
        setIsInitiatingPayment(false);
        return;
      }

      const serverOrderId: string = data.orderId;

      if (data.requiresRedirect && data.gatewayUrl) {
        const width = 480;
        const height = 650;
        const left = window.screenX + (window.outerWidth - width) / 2;
        const top = window.screenY + (window.outerHeight - height) / 2;
        pendingOrderIdRef.current = serverOrderId;
        const popup = window.open(
          data.gatewayUrl,
          "LaMiettePaymentGateway",
          `width=${width},height=${height},left=${left},top=${top}`
        );

        if (popup) {
          const poll = window.setInterval(() => {
            if (popup.closed) {
              window.clearInterval(poll);
              pendingOrderIdRef.current = null;
              setIsInitiatingPayment(false);
            }
          }, 500);
        }
      } else {
        const updatedCustomer: CustomerDetails = {
          ...customer,
          paymentMethod,
          paymentStatus:
            paymentMethod === "cash_on_pickup"
              ? "Pending (Cash at Pickup)"
              : "Paid",
          transactionId: data.transactionId,
        };
        const newOrder = placeOrder(updatedCustomer, serverOrderId);
        setActiveOrder(newOrder);
        setIsCheckoutStep(false);
        setIsInitiatingPayment(false);

        await createDatabaseOrder({
          orderId: newOrder.orderId,
          subtotal: newOrder.subtotal,
          customerName: customer.name,
          customerPhone: customer.phone,
          customerEmail: customer.email,
          pickupTime: customer.pickupTime,
          notes: customer.notes,
          paymentMethod,
          paymentStatus:
            paymentMethod === "cash_on_pickup"
              ? "Pending (Cash at Pickup)"
              : "Paid",
          transactionId: data.transactionId,
          items: cartItems.map((i) => ({
            productId: i.product.id,
            productName: i.product.name,
            price: i.product.price,
            quantity: i.quantity,
          })),
        });
      }
    } catch (err) {
      console.error("Payment initiation error", err);
      setCheckoutError("Network error while connecting to payment gateway.");
      setIsInitiatingPayment(false);
    }
  };

  const closeCartDrawer = () => {
    setIsCartOpen(false);
    setIsCheckoutStep(false);
    setActiveOrder(null);
  };

  return (
    <main className="min-h-screen bg-[#F7F1E5] text-[#221B12] selection:bg-[#D9A441] selection:text-[#221B12] relative">
      <div className="grain" />
      <Preloader onComplete={() => setIsPreloaderDone(true)} />
      <Navbar
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <Hero isPreloaderDone={isPreloaderDone} />
      <SignatureCollection
        onSelectProduct={setSelectedProduct}
        onAddToCart={addToCart}
      />
      <FeaturedProducts
        onSelectProduct={setSelectedProduct}
        onAddToCart={addToCart}
      />
      <ArtisanProcess />
      <Philosophy />
      <WhyChooseUs />
      <FreshBake />
      <ChefRecommendation />
      <SeasonalCollection />
      <Testimonials />
      <FAQ />
      <InstagramGallery />
      <Newsletter />
      <VisitBakery />
      <Footer />

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(product) => {
          addToCart(product);
          setSelectedProduct(null);
          setIsCartOpen(true);
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={closeCartDrawer}
        cartItems={cartItems}
        totalCartCount={totalCartCount}
        subtotal={calculateSubtotal()}
        updateQuantity={updateQuantity}
        isCheckoutStep={isCheckoutStep}
        setIsCheckoutStep={setIsCheckoutStep}
        activeOrder={activeOrder}
        customer={customer}
        setCustomer={setCustomer}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        isInitiatingPayment={isInitiatingPayment}
        checkoutError={checkoutError}
        onSubmitReservation={handleReservationSubmit}
      />
    </main>
  );
}
