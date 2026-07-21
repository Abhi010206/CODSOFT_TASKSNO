/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { BookOpen, Plus, Trash2, Edit2, AlertCircle, CheckCircle2, User, X } from "lucide-react";
import { User as UserType, Course } from "../types";

interface CoursesPanelProps {
  user: UserType;
  courses: Course[];
  onRefresh: () => void;
  token: string;
}

export default function CoursesPanel({ user, courses, onRefresh, token }: CoursesPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  // Form Fields
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [teacherId, setTeacherId] = useState("");

  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user.role === "admin") {
      fetchTeachers();
    }
  }, [user]);

  const fetchTeachers = async () => {
    try {
      const res = await fetch("/api/users/teachers", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setTeachers(data);
      }
    } catch (err) {
      console.error("Failed to load teachers roster", err);
    }
  };

  const resetForm = () => {
    setCode("");
    setName("");
    setDescription("");
    setTeacherId("");
    setEditingCourse(null);
    setError(null);
    setSuccessMsg(null);
  };

  const handleEditClick = (course: Course) => {
    setEditingCourse(course);
    setCode(course.code);
    setName(course.name);
    setDescription(course.description);
    setTeacherId(course.teacherId);
    setShowForm(true);
    setError(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !name || !teacherId) {
      setError("Course code, course name, and assigned teacher are required.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const payload = { code, name, description, teacherId };

    try {
      let url = "/api/courses";
      let method = "POST";

      if (editingCourse) {
        url = `/api/courses/${editingCourse.id}`;
        method = "PUT";
      }

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save course.");
      }

      setSuccessMsg(editingCourse ? "Course details updated successfully." : "Course registered in directory successfully.");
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
    if (!window.confirm("Are you sure you want to delete this course? Doing so will permanently wipe its academic assessments and logs.")) {
      return;
    }

    try {
      const res = await fetch(`/api/courses/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete course.");
      }
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete course.");
    }
  };

  const isAdmin = user.role === "admin";

  return (
    <div className="space-y-6" id="courses-panel">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            Academic Course Directories
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Browse active academy courses, curriculum structures, and assigned faculty members.
          </p>
        </div>

        {isAdmin && !showForm && (
          <button
            id="btn-add-course"
            onClick={() => { resetForm(); setShowForm(true); }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 transition-all duration-150 active:translate-y-[1px]"
          >
            <Plus className="w-4 h-4" />
            Create New Course
          </button>
        )}
      </div>

      {/* Form / Inline Creator */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6" id="course-form-container">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="font-bold text-slate-950 text-base">
              {editingCourse ? `Edit Course: ${editingCourse.code}` : "Create New Course Directory"}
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
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Course Code *</label>
                <input
                  id="course-code-input"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="CS101"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Course Name *</label>
                <input
                  id="course-name-input"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Introduction to Programming"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Description</label>
              <textarea
                id="course-desc-input"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Overview of curriculum modules and deliverables..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Assigned Instructor *</label>
              <select
                id="course-teacher-select"
                required
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              >
                <option value="">-- Choose Assigned Faculty member --</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.name} ({t.email})</option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                id="btn-cancel-course-form"
                type="button"
                onClick={() => { setShowForm(false); resetForm(); }}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-medium text-slate-700 transition-all"
              >
                Cancel
              </button>
              <button
                id="btn-submit-course-form"
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading ? "Saving..." : "Save Course"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cards Directory */}
      {!showForm && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.length > 0 ? (
            courses.map((course) => (
              <div
                key={course.id}
                className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group relative overflow-hidden"
              >
                {/* Decorative Accent */}
                <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-indigo-500 to-indigo-600" />

                <div className="space-y-4">
                  {/* Code & Actions */}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold font-mono tracking-wider">
                      {course.code}
                    </span>
                    {isAdmin && (
                      <div className="opacity-0 group-hover:opacity-100 transition-all duration-150 inline-flex gap-1 bg-white/90 backdrop-blur shadow-sm rounded-lg border border-slate-100 p-0.5">
                        <button
                          id={`btn-edit-course-${course.code}`}
                          onClick={() => handleEditClick(course)}
                          className="p-1 text-slate-400 hover:text-indigo-600 rounded hover:bg-slate-50 transition-all"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          id={`btn-delete-course-${course.code}`}
                          onClick={() => handleDelete(course.id)}
                          className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-slate-50 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Core Info */}
                  <div>
                    <h3 className="font-bold text-slate-900 text-base leading-tight">
                      {course.name}
                    </h3>
                    <p className="text-slate-500 text-xs mt-1.5 line-clamp-3">
                      {course.description || "No course description recorded yet. Detailed curriculum specifications pending faculty review."}
                    </p>
                  </div>
                </div>

                {/* Faculty details */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2.5">
                  <div className="p-1.5 bg-slate-50 text-slate-600 rounded-lg border border-slate-100">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Assigned Faculty</span>
                    <span className="text-xs font-semibold text-slate-800 leading-none">{course.teacherName}</span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full py-16 text-center text-slate-400 font-medium border border-dashed border-slate-200 rounded-3xl bg-white">
              No registered courses listed.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
