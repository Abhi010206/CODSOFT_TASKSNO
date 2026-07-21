/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { GraduationCap, Mail, Lock, Sparkles, LogIn } from "lucide-react";
import { motion } from "motion/react";

interface LoginViewProps {
  onLoginSuccess: (user: any, token: string) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all credentials.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSelect = (role: "admin" | "teacher" | "student") => {
    setError(null);
    if (role === "admin") {
      setEmail("admin@school.com");
      setPassword("admin123");
    } else if (role === "teacher") {
      setEmail("teacher@school.com");
      setPassword("teacher123");
    } else if (role === "student") {
      setEmail("student@school.com");
      setPassword("student123");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans selection:bg-indigo-500 selection:text-white">
      <div className="w-full max-w-md">
        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden"
          id="login-card"
        >
          {/* Header */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-8 text-center relative">
            <div className="absolute top-4 right-4 bg-indigo-500/20 text-indigo-300 text-xs px-2.5 py-1 rounded-full flex items-center gap-1 font-medium backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5" />
              Cloud Secured
            </div>
            
            <div className="inline-flex p-3.5 bg-white/10 rounded-xl mb-4 backdrop-blur-sm">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Cloud Academy
            </h1>
            <p className="text-slate-300 text-sm mt-1">
              Student Information & Management System
            </p>
          </div>

          {/* Form */}
          <div className="p-8">
            <form onSubmit={handleLogin} className="space-y-5">
              {error && (
                <div
                  className="bg-red-50 border-l-4 border-red-500 text-red-700 p-3.5 rounded text-sm font-medium"
                  id="login-error"
                >
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    id="email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@school.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-150 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="password-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-150 text-sm"
                  />
                </div>
              </div>

              <button
                id="login-submit"
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-4 rounded-xl shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:translate-y-[1px] transition-all duration-150 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    Sign In
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Accounts select panel */}
            <div className="mt-8 pt-6 border-t border-slate-100">
              <span className="block text-center text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Quick Select Demo Account
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  id="btn-quick-admin"
                  type="button"
                  onClick={() => handleQuickSelect("admin")}
                  className="px-2 py-2 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 transition-all text-center flex flex-col items-center gap-0.5 shadow-sm"
                >
                  <span className="text-slate-950">Admin</span>
                  <span className="text-[10px] text-slate-400 font-normal font-mono">admin123</span>
                </button>
                <button
                  id="btn-quick-teacher"
                  type="button"
                  onClick={() => handleQuickSelect("teacher")}
                  className="px-2 py-2 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 transition-all text-center flex flex-col items-center gap-0.5 shadow-sm"
                >
                  <span className="text-slate-950">Teacher</span>
                  <span className="text-[10px] text-slate-400 font-normal font-mono">teacher123</span>
                </button>
                <button
                  id="btn-quick-student"
                  type="button"
                  onClick={() => handleQuickSelect("student")}
                  className="px-2 py-2 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 transition-all text-center flex flex-col items-center gap-0.5 shadow-sm"
                >
                  <span className="text-slate-950">Student</span>
                  <span className="text-[10px] text-slate-400 font-normal font-mono">student123</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 mt-6 font-mono">
          © 2026 Cloud Academy Inc. • High Integrity Storage
        </p>
      </div>
    </div>
  );
}
