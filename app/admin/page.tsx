"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LogOut,
  ChefHat,
  ShoppingBag,
  DollarSign,
  TrendingUp,
  Users,
  Bell,
  Volume2,
  VolumeX,
  RefreshCw,
} from "lucide-react";
import { useCart, BakeryOrder, OrderStatus } from "@/context/CartContext";
import { parsePrice } from "@/lib/constants";
import {
  checkAdminSession,
  deleteDatabaseOrder,
  getDatabaseOrders,
  getDatabaseProductStock,
  logoutAdmin,
  toggleDatabaseProductStock,
  updateDatabaseOrderStatus,
  verifyAdminPasscode,
} from "@/lib/db-actions";
import {
  AdminTab,
  DEFAULT_BATCHES,
  OvenBatch,
  TABS,
} from "@/components/admin/admin-config";
import { AdminLoginGate } from "@/components/admin/AdminLoginGate";
import { OrdersTab } from "@/components/admin/OrdersTab";
import { InventoryTab } from "@/components/admin/InventoryTab";
import { OvenScheduleTab } from "@/components/admin/OvenScheduleTab";
import { AnalyticsTab } from "@/components/admin/AnalyticsTab";
import { OrderDetailModal } from "@/components/admin/OrderDetailModal";

export default function AdminDashboard() {
  const {
    orders,
    updateOrderStatus,
    deleteOrder,
    hydrateOrdersFromDb,
    productStock,
    toggleProductStock,
    hydrateStockFromDb,
  } = useCart();

  const [authenticated, setAuthenticated] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcodeError, setPasscodeError] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "All">("All");
  const [selectedOrder, setSelectedOrder] = useState<BakeryOrder | null>(null);
  const [ovenBatches, setOvenBatches] = useState<OvenBatch[]>(DEFAULT_BATCHES);
  const [mounted, setMounted] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [isSyncingDb, setIsSyncingDb] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newOrderAlert, setNewOrderAlert] = useState<BakeryOrder | null>(null);
  const [prevOrdersCount, setPrevOrdersCount] = useState(orders.length);

  const playOrderChime = useCallback(() => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.3, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          ctx.currentTime + start + duration
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };

      playTone(880, 0, 0.5);
      playTone(1174.66, 0.15, 0.8);

      window.setTimeout(() => {
        ctx.close().catch(() => {});
      }, 1500);
    } catch {
      // AudioContext blocked before user interaction
    }
  }, [soundEnabled]);

  const syncFromDatabase = useCallback(async () => {
    setIsSyncingDb(true);
    try {
      const [ordersRes, stockRes] = await Promise.all([
        getDatabaseOrders(),
        getDatabaseProductStock(),
      ]);
      if (ordersRes.success && ordersRes.data) {
        hydrateOrdersFromDb(ordersRes.data);
      }
      if (stockRes.success && stockRes.data) {
        hydrateStockFromDb(stockRes.data);
      }
    } catch (err) {
      console.error("Failed to sync admin dashboard from DB:", err);
    } finally {
      setIsSyncingDb(false);
    }
  }, [hydrateOrdersFromDb, hydrateStockFromDb]);

  // Verify signed HttpOnly admin session on mount
  useEffect(() => {
    setMounted(true);
    checkAdminSession().then((res) => {
      if (res.authenticated) {
        setAuthenticated(true);
      }
    });
  }, []);

  // Fetch authoritative orders & stock from PostgreSQL once authenticated
  useEffect(() => {
    if (authenticated) {
      syncFromDatabase();
    }
  }, [authenticated, syncFromDatabase]);

  // Real-time new order notification chime
  useEffect(() => {
    if (orders.length > prevOrdersCount && prevOrdersCount > 0) {
      setNewOrderAlert(orders[0]);
      playOrderChime();
    }
    setPrevOrdersCount(orders.length);
  }, [orders, prevOrdersCount, playOrderChime]);

  const handleLogin = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await verifyAdminPasscode(passcodeInput);
      if (res.success) {
        setAuthenticated(true);
        setPasscodeError(false);
      } else {
        setPasscodeError(true);
        setPasscodeInput("");
      }
    },
    [passcodeInput]
  );

  const handleLogout = useCallback(async () => {
    await logoutAdmin();
    setAuthenticated(false);
  }, []);

  // Escape key handler
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedOrder(null);
        setDeleteConfirm(null);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const kpis = useMemo(() => {
    const localToday = new Date().toLocaleDateString("en-CA");
    const todayOrders = orders.filter(
      (o) => new Date(o.createdAtISO).toLocaleDateString("en-CA") === localToday
    );
    const totalRevenue = todayOrders.reduce(
      (s, o) => s + parseFloat(o.subtotal),
      0
    );
    const pendingCount = orders.filter((o) => o.status !== "Completed").length;
    const avgOrder =
      todayOrders.length > 0 ? totalRevenue / todayOrders.length : 0;
    return {
      todayRevenue: totalRevenue.toFixed(2),
      todayOrderCount: todayOrders.length,
      avgOrder: avgOrder.toFixed(2),
      pendingCount,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = statusFilter === "All" || o.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        o.orderId.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        o.customer.phone.includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  const analyticsData = useMemo(() => {
    const categoryMap: Record<string, { revenue: number; count: number }> = {};
    orders.forEach((o) => {
      o.items.forEach((item) => {
        const cat = item.product.category;
        if (!categoryMap[cat]) categoryMap[cat] = { revenue: 0, count: 0 };
        const price = parsePrice(item.product.price);
        categoryMap[cat].revenue += price * item.quantity;
        categoryMap[cat].count += item.quantity;
      });
    });
    const maxRevenue = Math.max(
      ...Object.values(categoryMap).map((v) => v.revenue),
      1
    );
    return { categoryMap, maxRevenue };
  }, [orders]);

  const handleAdvanceStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus) => {
      updateOrderStatus(orderId, nextStatus);
      setSelectedOrder((prev) =>
        prev && prev.orderId === orderId ? { ...prev, status: nextStatus } : prev
      );
      await updateDatabaseOrderStatus(orderId, nextStatus);
    },
    [updateOrderStatus]
  );

  const handleDeleteOrder = useCallback(
    async (orderId: string) => {
      deleteOrder(orderId);
      await deleteDatabaseOrder(orderId);
    },
    [deleteOrder]
  );

  const handleToggleStock = useCallback(
    async (productId: string) => {
      toggleProductStock(productId);
      await toggleDatabaseProductStock(productId);
    },
    [toggleProductStock]
  );

  if (!mounted) return null;

  if (!authenticated) {
    return (
      <AdminLoginGate
        passcodeInput={passcodeInput}
        setPasscodeInput={setPasscodeInput}
        passcodeError={passcodeError}
        setPasscodeError={setPasscodeError}
        onSubmit={handleLogin}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0F0D0A] text-[#F7F1E5] selection:bg-[#D9A441] selection:text-[#0F0D0A]">
      {/* TOP BAR */}
      <header className="sticky top-0 z-50 bg-[#0F0D0A]/90 backdrop-blur-xl border-b border-[#F7F1E5]/8">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#D9A441] to-[#B06A2C] flex items-center justify-center">
              <ChefHat className="w-4 h-4 text-[#0F0D0A]" />
            </div>
            <div>
              <h1 className="text-sm font-serif font-bold text-[#F7F1E5] leading-tight">
                La Miette Brownie
              </h1>
              <p className="text-[9px] font-mono text-[#F7F1E5]/35 uppercase tracking-widest">
                Bakery Control
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              REAL-TIME SYNC
            </div>

            <button
              onClick={syncFromDatabase}
              disabled={isSyncingDb}
              className="flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border bg-white/5 text-[#F7F1E5]/70 border-white/10 hover:text-[#D9A441] hover:border-[#D9A441]/30 transition-all disabled:opacity-50"
              title="Sync orders from PostgreSQL"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncingDb ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Sync DB</span>
            </button>

            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                if (!soundEnabled) playOrderChime();
              }}
              className={`flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border transition-all ${
                soundEnabled
                  ? "bg-[#D9A441]/10 text-[#D9A441] border-[#D9A441]/30"
                  : "bg-white/5 text-white/40 border-white/10"
              }`}
              title={soundEnabled ? "Order Sound Alert Active" : "Sound Muted"}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {soundEnabled ? "Sound ON" : "Muted"}
              </span>
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-xs font-mono text-[#F7F1E5]/50 hover:text-red-400 transition-colors px-3 py-2 rounded-lg hover:bg-red-500/5"
              aria-label="Log out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* REAL-TIME NEW ORDER ALERT */}
      <AnimatePresence>
        {newOrderAlert && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-gradient-to-r from-amber-500/20 via-[#D9A441]/30 to-amber-500/20 border-b border-[#D9A441]/50 backdrop-blur-xl py-3 px-4"
          >
            <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#D9A441] text-[#0F0D0A] flex items-center justify-center animate-bounce shadow-[0_0_15px_#D9A441]">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#F7F1E5] flex items-center gap-2 font-mono">
                    <span>NEW RESERVATION RECEIVED!</span>
                    <span className="text-[#D9A441]">
                      #{newOrderAlert.orderId}
                    </span>
                  </h4>
                  <p className="text-[11px] text-[#F7F1E5]/80 font-mono">
                    Customer: <strong>{newOrderAlert.customer.name}</strong> (
                    {newOrderAlert.customer.phone}) — Pickup:{" "}
                    {newOrderAlert.customer.pickupTime}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedOrder(newOrderAlert);
                  setNewOrderAlert(null);
                }}
                className="px-4 py-1.5 rounded-full bg-[#D9A441] text-[#0F0D0A] text-xs font-mono font-bold hover:bg-white transition-all shrink-0"
              >
                View Order
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* KPI CARDS */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {[
            {
              label: "Today's Revenue",
              value: `৳${kpis.todayRevenue}`,
              icon: <DollarSign className="w-5 h-5" />,
              accent: "from-emerald-500/20 to-emerald-500/5",
              iconBg: "bg-emerald-500/15 text-emerald-400",
            },
            {
              label: "Today's Orders",
              value: kpis.todayOrderCount.toString(),
              icon: <ShoppingBag className="w-5 h-5" />,
              accent: "from-sky-500/20 to-sky-500/5",
              iconBg: "bg-sky-500/15 text-sky-400",
            },
            {
              label: "Avg Order Value",
              value: `৳${kpis.avgOrder}`,
              icon: <TrendingUp className="w-5 h-5" />,
              accent: "from-violet-500/20 to-violet-500/5",
              iconBg: "bg-violet-500/15 text-violet-400",
            },
            {
              label: "Pending Orders",
              value: kpis.pendingCount.toString(),
              icon: <Users className="w-5 h-5" />,
              accent: "from-amber-500/20 to-amber-500/5",
              iconBg: "bg-amber-500/15 text-amber-400",
            },
          ].map((kpi) => (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl bg-gradient-to-br ${kpi.accent} border border-[#F7F1E5]/6 p-4 md:p-5`}
            >
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] font-mono text-[#F7F1E5]/45 uppercase tracking-wider">
                  {kpi.label}
                </p>
                <div
                  className={`w-8 h-8 rounded-lg ${kpi.iconBg} flex items-center justify-center`}
                >
                  {kpi.icon}
                </div>
              </div>
              <p className="text-2xl md:text-3xl font-serif font-bold text-[#F7F1E5]">
                {kpi.value}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* TAB NAVIGATION */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-8">
        <div className="flex gap-1 overflow-x-auto scrollbar-none border-b border-[#F7F1E5]/8 pb-px">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-mono tracking-wide whitespace-nowrap transition-all border-b-2 -mb-px ${
                activeTab === tab.id
                  ? "border-[#D9A441] text-[#D9A441]"
                  : "border-transparent text-[#F7F1E5]/40 hover:text-[#F7F1E5]/70"
              }`}
              aria-label={`${tab.label} tab`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB CONTENT */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 pb-20">
        <AnimatePresence mode="wait">
          {activeTab === "orders" && (
            <OrdersTab
              orders={orders}
              filteredOrders={filteredOrders}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              deleteConfirm={deleteConfirm}
              setDeleteConfirm={setDeleteConfirm}
              onSelectOrder={setSelectedOrder}
              onAdvanceStatus={handleAdvanceStatus}
              onDeleteOrder={handleDeleteOrder}
            />
          )}

          {activeTab === "inventory" && (
            <InventoryTab
              productStock={productStock}
              onToggleStock={handleToggleStock}
            />
          )}

          {activeTab === "oven" && (
            <OvenScheduleTab
              ovenBatches={ovenBatches}
              orders={orders}
              onToggleBatch={(id) =>
                setOvenBatches((prev) =>
                  prev.map((b) =>
                    b.id === id ? { ...b, active: !b.active } : b
                  )
                )
              }
            />
          )}

          {activeTab === "analytics" && (
            <AnalyticsTab
              orders={orders}
              categoryMap={analyticsData.categoryMap}
              maxRevenue={analyticsData.maxRevenue}
            />
          )}
        </AnimatePresence>
      </div>

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onAdvanceStatus={handleAdvanceStatus}
      />
    </div>
  );
}
