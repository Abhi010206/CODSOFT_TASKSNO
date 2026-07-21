/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Sparkles, TrendingUp, Calendar, AlertCircle, RefreshCw, Award, BookOpen } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Cell, PieChart, Pie } from "recharts";
import Markdown from "react-markdown";
import { User, StudentProfile, Course, AttendanceRecord, GradeRecord } from "../types";

interface AnalyticsPanelProps {
  user: User;
  students: StudentProfile[];
  courses: Course[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  token: string;
}

export default function AnalyticsPanel({ user, students, courses, attendance, grades, token }: AnalyticsPanelProps) {
  const [aiReport, setAiReport] = useState<string>("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [errorAi, setErrorAi] = useState<string | null>(null);

  // Generate general overview metrics
  const totalStudents = students.length;
  const totalCourses = courses.length;

  const validGrades = grades.filter(g => g.maxScore > 0);
  const avgGradePercent = validGrades.length > 0
    ? Math.round(validGrades.reduce((sum, g) => sum + (g.score / g.maxScore) * 100, 0) / validGrades.length)
    : 0;

  const presentCount = attendance.filter(a => a.status === "present" || a.status === "late").length;
  const attRate = attendance.length > 0
    ? Math.round((presentCount / attendance.length) * 100)
    : 0;

  // Compile Course Performance Data
  const coursePerformanceMap: Record<string, { totalPct: number; count: number; name: string }> = {};
  courses.forEach(c => {
    coursePerformanceMap[c.id] = { totalPct: 0, count: 0, name: c.code };
  });

  grades.forEach(g => {
    if (coursePerformanceMap[g.courseId]) {
      coursePerformanceMap[g.courseId].totalPct += (g.score / g.maxScore) * 100;
      coursePerformanceMap[g.courseId].count += 1;
    }
  });

  const courseData = Object.entries(coursePerformanceMap)
    .map(([id, item]) => ({
      name: item.name,
      average: item.count > 0 ? Math.round(item.totalPct / item.count) : 0,
    }))
    .filter(item => item.average > 0);

  // Compile Attendance Distribution Data
  const attStatusMap: Record<string, number> = { present: 0, absent: 0, late: 0, excused: 0 };
  attendance.forEach(a => {
    if (attStatusMap[a.status] !== undefined) {
      attStatusMap[a.status]++;
    }
  });

  const attendanceData = Object.entries(attStatusMap).map(([status, count]) => ({
    name: status.toUpperCase(),
    value: count,
  })).filter(item => item.value > 0);

  const PIE_COLORS = ["#10b981", "#ef4444", "#f59e0b", "#6366f1"];

  // Fetch AI summary from server using Gemini SDK proxy endpoint
  const fetchAiReport = async (force: boolean = false) => {
    if (aiReport && !force) return;

    setLoadingAi(true);
    setErrorAi(null);
    try {
      const url = user.role === "student" 
        ? `/api/analytics/ai?studentId=${user.id}` 
        : `/api/analytics/ai`;

      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to trigger AI advisor telemetry.");
      }
      setAiReport(data.report);
    } catch (err: any) {
      setErrorAi(err.message || "Something went wrong.");
    } finally {
      setLoadingAi(false);
    }
  };

  useEffect(() => {
    fetchAiReport();
  }, [user.id]);

  return (
    <div className="space-y-8" id="analytics-panel">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-indigo-600" />
          {user.role === "student" ? "My Academic Report Card & Advisory" : "Campus Analytics Dashboard"}
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          {user.role === "student" 
            ? "Inspect your attendance rates, grades across active coursework, and fetch study recommendations from Gemini AI."
            : "Monitor real-time institutional metrics, class attendance, course grade statistics, and institutional Gemini AI reports."
          }
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {user.role !== "student" && (
          <>
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Students</span>
                <span className="text-2xl font-bold text-slate-950 mt-0.5">{totalStudents}</span>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Courses</span>
                <span className="text-2xl font-bold text-slate-950 mt-0.5">{totalCourses}</span>
              </div>
            </div>
          </>
        )}

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 col-span-2 lg:col-span-1">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Calendar className="w-6 h-6" />
          </div>
          <div className="w-full">
            <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Attendance Rate</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold text-slate-950">{attRate}%</span>
              <span className="text-xs text-emerald-600 font-medium font-mono">Institutional Target 90%</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 col-span-2 lg:col-span-1">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Award className="w-6 h-6" />
          </div>
          <div className="w-full">
            <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Grade Average</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold text-slate-950">{avgGradePercent}%</span>
              <span className="text-xs text-indigo-600 font-medium font-mono">Pass threshold 60%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Course Grades Bar Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
            {user.role === "student" ? "My Grade Breakdown per Course (%)" : "Academic Course Average Comparison (%)"}
          </h3>
          <div className="h-64 w-full">
            {courseData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={courseData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <RechartsTooltip 
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{ borderRadius: "8px", border: "1px solid #f1f5f9", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.05)" }}
                  />
                  <Bar dataKey="average" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={45}>
                    {courseData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.average >= 80 ? "#4f46e5" : entry.average >= 70 ? "#818cf8" : "#a5b4fc"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm border border-dashed border-slate-200 rounded-xl">
                No active graded coursework found.
              </div>
            )}
          </div>
        </div>

        {/* Attendance Pie Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
            Attendance Distribution (Sessions)
          </h3>
          <div className="h-64 w-full flex flex-col justify-between">
            {attendanceData.length > 0 ? (
              <>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={attendanceData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {attendanceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Legend list */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  {attendanceData.map((item, index) => (
                    <div key={item.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                      <span className="font-mono">{item.name}: {item.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm border border-dashed border-slate-200 rounded-xl">
                No marked attendance sheets found.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Academic Advisor Summary (Gemini-3.5-Flash powered) */}
      <div className="bg-slate-900 text-white rounded-3xl p-8 relative overflow-hidden shadow-xl border border-slate-800">
        <div className="absolute top-0 right-0 transform translate-x-12 -translate-y-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 transform -translate-x-12 translate-y-12 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-6">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white tracking-tight">
                  {user.role === "student" ? "AI Study Advisor" : "Institutional AI Analytics Insights"}
                </h3>
                <span className="bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-[10px] uppercase font-mono px-2 py-0.5 rounded font-semibold tracking-wider">
                  Gemini Flash
                </span>
              </div>
              <p className="text-slate-400 text-xs mt-0.5">
                {user.role === "student" 
                  ? "Receive bespoke recommendations based on your unique academic performance." 
                  : "Comprehensive administrative summary highlighting course effectiveness and student progress."
                }
              </p>
            </div>
          </div>

          <button
            id="btn-trigger-ai"
            onClick={() => fetchAiReport(true)}
            disabled={loadingAi}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all duration-150 disabled:opacity-40 shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-95"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAi ? "animate-spin" : ""}`} />
            Refresh Advisor Report
          </button>
        </div>

        {/* Content Box */}
        {loadingAi ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-slate-400 text-xs font-mono tracking-wider animate-pulse">
              Gemini is evaluating academic records...
            </span>
          </div>
        ) : errorAi ? (
          <div className="p-4 bg-red-950/40 border border-red-900/50 text-red-300 rounded-2xl text-xs font-mono flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            {errorAi}
          </div>
        ) : aiReport ? (
          <div className="prose prose-invert prose-indigo prose-sm max-w-none text-slate-300 font-sans leading-relaxed selection:bg-indigo-500 selection:text-white" id="ai-report-box">
            <Markdown>{aiReport}</Markdown>
          </div>
        ) : (
          <div className="text-center py-8 text-slate-500 text-sm">
            Ready to fetch custom school report card intelligence.
          </div>
        )}
      </div>
    </div>
  );
}
