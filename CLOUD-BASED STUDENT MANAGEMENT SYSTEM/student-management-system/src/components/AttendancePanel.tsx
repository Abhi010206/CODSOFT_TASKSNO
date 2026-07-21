/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ClipboardCheck, Calendar, Filter, User, BookOpen, Clock, AlertCircle, CheckCircle2 } from "lucide-react";
import { User as UserType, StudentProfile, Course, AttendanceRecord, AttendanceStatus } from "../types";

interface AttendancePanelProps {
  user: UserType;
  students: StudentProfile[];
  courses: Course[];
  attendance: AttendanceRecord[];
  onRefresh: () => void;
  token: string;
}

export default function AttendancePanel({ user, students, courses, attendance, onRefresh, token }: AttendancePanelProps) {
  // Filters/Selection
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedDate, setSelectedDate] = useState("2026-07-21"); // Matches UTC simulated date
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<Record<string, "saved" | "error">>({});

  // Initialize course on mount
  useEffect(() => {
    if (courses.length > 0 && !selectedCourse) {
      setSelectedCourse(courses[0].id);
    }
  }, [courses]);

  const handleMarkAttendance = async (studentId: string, status: AttendanceStatus) => {
    setSavingId(studentId);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentId,
          courseId: selectedCourse,
          date: selectedDate,
          status,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to save attendance.");
      }

      setSaveStatus(prev => ({ ...prev, [studentId]: "saved" }));
      onRefresh();
      setTimeout(() => {
        setSaveStatus(prev => {
          const updated = { ...prev };
          delete updated[studentId];
          return updated;
        });
      }, 1500);
    } catch (err) {
      setSaveStatus(prev => ({ ...prev, [studentId]: "error" }));
    } finally {
      setSavingId(null);
    }
  };

  const getStatusButtonClass = (studentId: string, buttonStatus: AttendanceStatus, activeStatus?: string) => {
    const isActive = activeStatus === buttonStatus;
    switch (buttonStatus) {
      case "present":
        return isActive 
          ? "bg-emerald-600 border-emerald-600 text-white font-semibold"
          : "hover:bg-emerald-50 text-emerald-600 border-emerald-200 hover:border-emerald-300 bg-white";
      case "absent":
        return isActive 
          ? "bg-red-600 border-red-600 text-white font-semibold"
          : "hover:bg-red-50 text-red-600 border-red-200 hover:border-red-300 bg-white";
      case "late":
        return isActive 
          ? "bg-amber-500 border-amber-500 text-white font-semibold"
          : "hover:bg-amber-50 text-amber-600 border-amber-200 hover:border-amber-300 bg-white";
      case "excused":
        return isActive 
          ? "bg-slate-600 border-slate-600 text-white font-semibold"
          : "hover:bg-slate-100 text-slate-600 border-slate-200 hover:border-slate-300 bg-white";
    }
  };

  // Student list filter
  const isStudent = user.role === "student";

  // Filter attendance for display
  const getStudentStatusOnDate = (studentId: string) => {
    const record = attendance.find(a => a.studentId === studentId && a.courseId === selectedCourse && a.date === selectedDate);
    return record?.status;
  };

  return (
    <div className="space-y-6" id="attendance-panel">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <ClipboardCheck className="w-6 h-6 text-indigo-600" />
          Academic Attendance Sheets
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          {isStudent 
            ? "Inspect your daily log sheet logs across registered course programs."
            : "Mark present, late, excused or absent rosters for active students instantly in real time."
          }
        </p>
      </div>

      {isStudent ? (
        // STUDENT ATTENDANCE LOG VIEW
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
            My Historic Log Sheet
          </h3>
          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold tracking-wider uppercase text-[10px]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Course Name</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Attested By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {attendance.length > 0 ? (
                  attendance.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-mono text-slate-600">{record.date}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-950">{record.courseName}</td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                          record.status === "present" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                          record.status === "absent" ? "bg-red-50 text-red-700 border border-red-100" :
                          record.status === "late" ? "bg-amber-50 text-amber-700 border border-amber-100" :
                          "bg-slate-100 text-slate-700"
                        }`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 font-medium">{record.markedByName}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 font-medium">
                      No attendance sheets recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        // TEACHER / ADMIN MARK ATTENDANCE WORKSPACE
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden space-y-6 p-6">
          {/* Setup controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Active Class Course</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <BookOpen className="w-4 h-4" />
                </span>
                <select
                  id="attendance-course-select"
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">-- Choose Course --</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.code} • {c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Marking Date</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Calendar className="w-4 h-4" />
                </span>
                <input
                  id="attendance-date-input"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* Student attendance tracking roster list */}
          {selectedCourse ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs text-slate-400 border-b border-slate-100 pb-2">
                <span className="font-semibold text-slate-500">Student Name</span>
                <span className="font-semibold text-slate-500">Attendance Status marking</span>
              </div>

              <div className="divide-y divide-slate-100">
                {students.map((student) => {
                  const activeStatus = getStudentStatusOnDate(student.id);
                  const statusSaved = saveStatus[student.id];

                  return (
                    <div key={student.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {/* Name info */}
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                          <User className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{student.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{student.rollNumber}</div>
                        </div>
                      </div>

                      {/* Controls and real-time save notifications */}
                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        {statusSaved === "saved" && (
                          <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 font-mono transition-all">
                            <CheckCircle2 className="w-3 h-3" /> Saved
                          </span>
                        )}
                        {statusSaved === "error" && (
                          <span className="text-[10px] text-red-600 font-semibold flex items-center gap-1 font-mono transition-all">
                            <AlertCircle className="w-3 h-3" /> Retry
                          </span>
                        )}
                        {savingId === student.id && (
                          <span className="text-[10px] text-slate-400 font-mono animate-pulse">
                            Sending...
                          </span>
                        )}

                        <div className="inline-flex rounded-xl border border-slate-200 p-0.5 gap-0.5 bg-slate-50">
                          {(["present", "absent", "late", "excused"] as AttendanceStatus[]).map((status) => (
                            <button
                              id={`btn-mark-${student.id}-${status}`}
                              key={status}
                              onClick={() => handleMarkAttendance(student.id, status)}
                              disabled={savingId !== null}
                              className={`px-3 py-1.5 rounded-lg text-[10px] uppercase font-semibold border transition-all duration-150 ${getStatusButtonClass(student.id, status, activeStatus)}`}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 font-medium border border-dashed border-slate-200 rounded-xl">
              Please choose an active course above to fetch class rosters.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
