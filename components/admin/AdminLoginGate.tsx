"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock } from "lucide-react";

interface AdminLoginGateProps {
  passcodeInput: string;
  setPasscodeInput: (val: string) => void;
  passcodeError: boolean;
  setPasscodeError: (val: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function AdminLoginGate({
  passcodeInput,
  setPasscodeInput,
  passcodeError,
  setPasscodeError,
  onSubmit,
}: AdminLoginGateProps) {
  return (
    <div className="min-h-screen bg-[#0F0D0A] flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-[#D9A441]/8 blur-[160px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md"
      >
        <div className="rounded-3xl bg-[#1A1612]/80 backdrop-blur-2xl border border-[#F7F1E5]/10 p-8 md:p-10 shadow-2xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#D9A441] to-[#B06A2C] flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[#D9A441]/20">
              <Lock className="w-7 h-7 text-[#0F0D0A]" />
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#F7F1E5]">
              La Miette Brownie
            </h1>
            <p className="text-[#F7F1E5]/40 text-xs font-mono mt-1 tracking-widest uppercase">
              Admin Dashboard
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="admin-passcode"
                className="text-[10px] font-mono text-[#D9A441] uppercase tracking-widest block mb-2"
              >
                Staff Passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                autoFocus
                value={passcodeInput}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  setPasscodeError(false);
                }}
                placeholder="Enter staff passcode"
                className={`w-full px-5 py-3.5 rounded-xl bg-[#F7F1E5]/5 border text-[#F7F1E5] placeholder-[#F7F1E5]/25 text-sm tracking-[0.25em] text-center font-mono focus:outline-none transition-colors ${
                  passcodeError
                    ? "border-red-500/60 bg-red-500/5"
                    : "border-[#F7F1E5]/15 focus:border-[#D9A441]"
                }`}
              />
              <AnimatePresence>
                {passcodeError && (
                  <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-red-400 text-xs text-center mt-2 font-mono"
                  >
                    Invalid passcode. Try again.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D9A441] to-[#B06A2C] text-[#0F0D0A] text-sm font-bold tracking-wide hover:shadow-lg hover:shadow-[#D9A441]/20 transition-all duration-300 active:scale-[0.98]"
            >
              Unlock Dashboard
            </button>
          </form>

          <p className="text-center text-[#F7F1E5]/20 text-[10px] font-mono mt-6 tracking-wide">
            AUTHORIZED PERSONNEL ONLY
          </p>
        </div>
      </motion.div>
    </div>
  );
}
