import { AppError } from "@/server/http/errors";

export function computeGrade(total: number) {
  if (total >= 70) return "A";
  if (total >= 60) return "B";
  if (total >= 50) return "C";
  if (total >= 45) return "D";
  return "F";
}

export function validateAndComputeScores(params: { assignment: number; test: number; exam: number }) {
  const assignment = Math.trunc(params.assignment);
  const test = Math.trunc(params.test);
  const exam = Math.trunc(params.exam);

  if (assignment < 0 || test < 0 || exam < 0) {
    throw new AppError({ status: 400, code: "INVALID_SCORE", message: "Scores cannot be negative." });
  }

  const ca = assignment + test;
  if (ca > 30) throw new AppError({ status: 400, code: "CA_LIMIT", message: "CA cannot exceed 30." });
  if (exam > 70) throw new AppError({ status: 400, code: "EXAM_LIMIT", message: "Exam cannot exceed 70." });

  const total = ca + exam;
  if (total > 100) throw new AppError({ status: 400, code: "TOTAL_LIMIT", message: "Total cannot exceed 100." });

  return { assignment, test, exam, total, grade: computeGrade(total) };
}

