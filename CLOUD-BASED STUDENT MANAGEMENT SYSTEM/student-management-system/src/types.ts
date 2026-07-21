/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'admin' | 'teacher' | 'student';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface StudentProfile {
  id: string; // matches User.id for student role users
  name: string;
  email: string;
  rollNumber: string;
  dob: string;
  phone: string;
  guardianName: string;
  guardianPhone: string;
  createdAt: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  description: string;
  teacherId: string; // ID of the teacher User
  teacherName: string;
  createdAt: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  markedBy: string; // Teacher or Admin ID
  markedByName: string;
  createdAt: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  assignmentName: string;
  score: number;
  maxScore: number;
  grade: string; // A, B, C, etc.
  remarks?: string;
  gradedBy: string; // Teacher or Admin ID
  gradedByName: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
}

export interface DashboardStats {
  totalStudents: number;
  totalCourses: number;
  averageGradeScore: number;
  overallAttendanceRate: number;
}
