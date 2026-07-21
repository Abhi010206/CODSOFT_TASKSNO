/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { FileSpreadsheet, Plus, Trash2, BookOpen, User, AlertCircle, CheckCircle2, Award, FileText, Calendar, X } from "lucide-react";
import { User as UserType, StudentProfile, Course, GradeRecord } from "../types";

interface GradesPanelProps {
  user: UserType;
  students: StudentProfile[];
  courses: Course[];
  grades: GradeRecord[];
  onRefresh: () => void;
  token: string;
}

export default function GradesPanel({ user, students, courses, grades, onRefresh, token }: GradesPanelProps) {
  const [showForm, setShowForm] = useState(false);

  // Form Fields
  const [studentId, setStudentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [assignmentName, setAssignmentName] = useState("");
  const [score, setScore] = useState("");
  const [maxScore, setMaxScore] = useState("100");
  const [remarks, setRemarks] = useState("");
  const [date, setDate] = useState("2026-07-21");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const resetForm = () => {
    setStudentId("");
    setCourseId("");
    setAssignmentName("");
    setScore("");
    setMaxScore("100");
    setRemarks("");
    setDate("2026-07-21");
    setError(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !courseId || !assignmentName || score === "" || !maxScore) {
      setError("Please complete all required fields.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const payload = {
      studentId,
      courseId,
      assignmentName,
      score: Number(score),
      maxScore: Number(maxScore),
      remarks,
      date,
    };

    try {
      const res = await fetch("/api/grades", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to log grade record.");
      }

      setSuccessMsg("Grade assessment recorded successfully.");
      setTimeout(() => {
        setShowForm(false);
        resetForm();
        onRefresh();
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this grade record?")) {
      return;
    }

    try {
      const res = await fetch(`/api/grades/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete grade entry.");
      }

      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete grade record.");
    }
  };

  const isStudent = user.role === "student";
  const canManage = user.role === "admin" || user.role === "teacher";

  const getGradeBadgeStyle = (grade: string) => {
    switch (grade) {
      case "A":
        return "bg-emerald-50 text-emerald-700 border-emerald-100";
      case "B":
        return "bg-indigo-50 text-indigo-700 border-indigo-100";
      case "C":
        return "bg-amber-50 text-amber-700 border-amber-100";
      case "D":
        return "bg-orange-50 text-orange-700 border-orange-100";
      default:
        return "bg-red-50 text-red-700 border-red-100";
    }
  };

  return (
    <div className="space-y-6" id="grades-panel">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-indigo-600" />
            Gradebook & Assessments
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            {isStudent 
              ? "Inspect your academic scores, assignment feedback, and final subject marks."
              : "Record coursework assessment scores, midterms, quizzes, and constructive feedback."
            }
          </p>
        </div>

        {canManage && !showForm && (
          <button
            id="btn-add-grade"
            onClick={() => { resetForm(); setShowForm(true); }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 transition-all duration-150 active:translate-y-[1px]"
          >
            <Plus className="w-4 h-4" />
            Record New Grade
          </button>
        )}
      </div>

      {/* Grade Form View */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6" id="grade-form-container">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="font-bold text-slate-950 text-base">
              Record Grade Assessment
            </h3>
            <button
              onClick={() => { setShowForm(false); resetForm(); }}
              className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-3.5 rounded text-xs font-mono flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                {error}
              </div>
            )}
            {successMsg && (
              <div className="bg-emerald-50 border-l-4 border-emerald-500 text-emerald-700 p-3.5 rounded text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                {successMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Select Student *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <User className="w-4 h-4" />
                  </span>
                  <select
                    id="grade-student-select"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="">-- Choose Student --</option>
                    {students.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.rollNumber})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Select Course *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <select
                    id="grade-course-select"
                    required
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="">-- Choose Course --</option>
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>{c.code} • {c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Assignment/Exam Name *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <FileText className="w-4 h-4" />
                  </span>
                  <input
                    id="grade-assignment-input"
                    type="text"
                    required
                    value={assignmentName}
                    onChange={(e) => setAssignmentName(e.target.value)}
                    placeholder="Midterm Exam, Assignment 1"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Assessment Date</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Calendar className="w-4 h-4" />
                  </span>
                  <input
                    id="grade-date-input"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Student Score *</label>
                <input
                  id="grade-score-input"
                  type="number"
                  min="0"
                  step="0.1"
                  required
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="85"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Max Possible Score *</label>
                <input
                  id="grade-maxscore-input"
                  type="number"
                  min="1"
                  required
                  value={maxScore}
                  onChange={(e) => setMaxScore(e.target.value)}
                  placeholder="100"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Instructor Remarks</label>
              <textarea
                id="grade-remarks-input"
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Good analytical structures. Clear mathematical equations..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                id="btn-cancel-grade-form"
                type="button"
                onClick={() => { setShowForm(false); resetForm(); }}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-medium text-slate-700 transition-all"
              >
                Cancel
              </button>
              <button
                id="btn-submit-grade-form"
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading ? "Recording..." : "Record Grade"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grades List Table */}
      {!showForm && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
              Assessment Entries Directory
            </h3>
            <div className="text-xs text-slate-400 font-mono">
              Total Grades Logged: {grades.length}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold tracking-wider uppercase text-[10px]">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Course Name</th>
                  <th className="py-3 px-4">Assessment</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Letter Grade</th>
                  <th className="py-3 px-4">Instructor Feedback</th>
                  {canManage && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {grades.length > 0 ? (
                  grades.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/50 transition-all">
                      <td className="py-3.5 px-4 font-semibold text-slate-950">
                        {record.studentName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{record.courseName}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{record.assignmentName}</div>
                        <div className="text-slate-400 font-mono text-[9px]">{record.date}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                        {record.score} / {record.maxScore}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center justify-center w-7 h-7 font-bold rounded-full border text-[11px] ${getGradeBadgeStyle(record.grade)}`}>
                          {record.grade}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 max-w-xs italic leading-tight">
                        {record.remarks || "—"}
                      </td>
                      {canManage && (
                        <td className="py-3.5 px-4 text-right">
                          <button
                            id={`btn-delete-grade-${record.id}`}
                            onClick={() => handleDelete(record.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            title="Delete Grade Entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                      No gradebook records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
