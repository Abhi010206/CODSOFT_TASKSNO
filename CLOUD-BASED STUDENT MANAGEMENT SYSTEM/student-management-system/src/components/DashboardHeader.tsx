/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LogOut, User as UserIcon, GraduationCap, Sparkles, Shield, UserCheck } from "lucide-react";
import { User } from "../types";

interface DashboardHeaderProps {
  user: User;
  onLogout: () => void;
}

export default function DashboardHeader({ user, onLogout }: DashboardHeaderProps) {
  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return (
          <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 text-xs px-2.5 py-1 rounded-full font-medium border border-red-100">
            <Shield className="w-3.5 h-3.5" />
            System Administrator
          </span>
        );
      case "teacher":
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-xs px-2.5 py-1 rounded-full font-medium border border-emerald-100">
            <UserCheck className="w-3.5 h-3.5" />
            Faculty Teacher
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 text-xs px-2.5 py-1 rounded-full font-medium border border-indigo-100">
            <GraduationCap className="w-3.5 h-3.5" />
            Student Academic
          </span>
        );
    }
  };

  return (
    <header className="bg-white border-b border-slate-100 sticky top-0 z-40 backdrop-blur-md bg-white/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-md shadow-indigo-600/10">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight text-lg">Cloud Academy</span>
              <span className="hidden sm:inline-block text-slate-400 text-xs font-mono ml-2 border-l border-slate-200 pl-2">SIS v1.2</span>
            </div>
          </div>

          {/* User Details & Sign Out */}
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end text-right">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-950">{user.name}</span>
                {getRoleBadge(user.role)}
              </div>
              <span className="text-xs text-slate-400 font-mono mt-0.5">{user.email}</span>
            </div>

            <div className="h-8 w-[1px] bg-slate-100 hidden md:block" />

            <button
              id="btn-sign-out"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 hover:border-red-200 text-slate-600 hover:text-red-600 hover:bg-red-50/50 rounded-xl transition-all duration-150 text-xs font-medium"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
