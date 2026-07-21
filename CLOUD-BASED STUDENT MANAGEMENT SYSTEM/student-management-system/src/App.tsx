/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { 
  TrendingUp, 
  User, 
  BookOpen, 
  ClipboardCheck, 
  FileSpreadsheet, 
  Sparkles, 
  Users, 
  ShieldCheck,
  AlertCircle
} from "lucide-react";
import LoginView from "./components/LoginView";
import DashboardHeader from "./components/DashboardHeader";
import AnalyticsPanel from "./components/AnalyticsPanel";
import StudentsPanel from "./components/StudentsPanel";
import CoursesPanel from "./components/CoursesPanel";
import AttendancePanel from "./components/AttendancePanel";
import GradesPanel from "./components/GradesPanel";
import { User as UserType, StudentProfile, Course, AttendanceRecord, GradeRecord } from "./types";

export default function App() {
  const [authState, setAuthState] = useState<{ user: UserType | null; token: string | null }>(() => {
    const savedUser = localStorage.getItem("sis_user");
    const savedToken = localStorage.getItem("sis_token");
    if (savedUser && savedToken) {
      try {
        return { user: JSON.parse(savedUser), token: savedToken };
      } catch (e) {
        return { user: null, token: null };
      }
    }
    return { user: null, token: null };
  });

  const [activeTab, setActiveTab] = useState("analytics");
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoginSuccess = (user: UserType, token: string) => {
    localStorage.setItem("sis_user", JSON.stringify(user));
    localStorage.setItem("sis_token", token);
    setAuthState({ user, token });
    setActiveTab("analytics");
  };

  const handleLogout = () => {
    localStorage.removeItem("sis_user");
    localStorage.removeItem("sis_token");
    setAuthState({ user: null, token: null });
    setStudents([]);
    setCourses([]);
    setAttendance([]);
    setGrades([]);
  };

  const fetchAllData = async () => {
    if (!authState.token) return;
    setLoading(true);
    setError(null);

    try {
      const headers = { Authorization: `Bearer ${authState.token}` };

      const [resStudents, resCourses, resAttendance, resGrades] = await Promise.all([
        fetch("/api/students", { headers }),
        fetch("/api/courses", { headers }),
        fetch("/api/attendance", { headers }),
        fetch("/api/grades", { headers })
      ]);

      const dataStudents = await resStudents.json();
      const dataCourses = await resCourses.json();
      const dataAttendance = await resAttendance.json();
      const dataGrades = await resGrades.json();

      if (!resStudents.ok || !resCourses.ok || !resAttendance.ok || !resGrades.ok) {
        throw new Error("Failed to load school telemetry records.");
      }

      setStudents(dataStudents);
      setCourses(dataCourses);
      setAttendance(dataAttendance);
      setGrades(dataGrades);
    } catch (err: any) {
      setError(err.message || "Failed to load database. Please re-authenticate.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authState.token) {
      fetchAllData();
    }
  }, [authState.token]);

  // Authenticate flow
  if (!authState.user || !authState.token) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  const role = authState.user.role;

  // Filter allowed navigation tabs depending on user privileges
  const tabs = [
    { id: "analytics", label: "AI Insights & Analytics", icon: TrendingUp },
    { id: "students", label: "Student Profiles", icon: User, allowed: ["admin", "teacher"] },
    { id: "courses", label: "Academic Courses", icon: BookOpen, allowed: ["admin", "teacher", "student"] },
    { id: "attendance", label: "Class Attendance", icon: ClipboardCheck, allowed: ["admin", "teacher", "student"] },
    { id: "grades", label: "Assessments & Grades", icon: FileSpreadsheet, allowed: ["admin", "teacher", "student"] }
  ].filter(tab => !tab.allowed || tab.allowed.includes(role));

  const renderActiveTab = () => {
    if (loading) {
      return (
        <div className="py-24 flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-400 text-xs font-mono animate-pulse">Syncing Cloud Database...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl flex items-start gap-4">
          <AlertCircle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Database Sync Error</h4>
            <p className="text-xs text-slate-600 mt-1">{error}</p>
            <button 
              onClick={fetchAllData}
              className="mt-4 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold"
            >
              Retry Database Load
            </button>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case "analytics":
        return (
          <AnalyticsPanel 
            user={authState.user} 
            students={students} 
            courses={courses} 
            attendance={attendance} 
            grades={grades} 
            token={authState.token}
          />
        );
      case "students":
        return (
          <StudentsPanel 
            user={authState.user} 
            students={students} 
            onRefresh={fetchAllData} 
            token={authState.token}
          />
        );
      case "courses":
        return (
          <CoursesPanel 
            user={authState.user} 
            courses={courses} 
            onRefresh={fetchAllData} 
            token={authState.token}
          />
        );
      case "attendance":
        return (
          <AttendancePanel 
            user={authState.user} 
            students={students} 
            courses={courses} 
            attendance={attendance} 
            onRefresh={fetchAllData} 
            token={authState.token}
          />
        );
      case "grades":
        return (
          <GradesPanel 
            user={authState.user} 
            students={students} 
            courses={courses} 
            grades={grades} 
            onRefresh={fetchAllData} 
            token={authState.token}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      {/* Top Navigation Header */}
      <DashboardHeader user={authState.user} onLogout={handleLogout} />

      {/* Roster Container */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col lg:flex-row gap-8">
        
        {/* Left Hand Navigation Sidebar Tab Rail */}
        <aside className="w-full lg:w-64 shrink-0" id="sidebar-navigation">
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            
            {/* Context Widget */}
            <div className="p-3 bg-gradient-to-br from-indigo-950 to-slate-900 text-white rounded-xl flex items-center gap-3 shadow">
              <div className="p-2 bg-white/10 rounded-lg">
                <ShieldCheck className="w-5 h-5 text-indigo-300" />
              </div>
              <div>
                <span className="block text-[10px] text-indigo-200 uppercase tracking-wider font-semibold font-mono">Workspace Role</span>
                <span className="text-xs font-bold font-sans uppercase tracking-tight">{role} Console</span>
              </div>
            </div>

            {/* Nav Tabs */}
            <nav className="flex flex-col gap-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    id={`tab-nav-${tab.id}`}
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                      isActive 
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10" 
                        : "text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/50"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Primary Workspace Panel Area */}
        <main className="flex-1 bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm min-h-[500px]" id="primary-workspace">
          {renderActiveTab()}
        </main>

      </div>
    </div>
  );
}
