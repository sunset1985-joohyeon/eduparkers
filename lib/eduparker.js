// lib/eduparker.js
// ─── Supabase 클라이언트 + 모든 DB 함수 ───

import { createClient } from "@supabase/supabase-js";

// ─── 1. Supabase 클라이언트 초기화 ───
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ─── 2. 인증 함수 ───

/** 회원가입 */
export async function signUp({ email, password, name, highSchool }) {
  // Supabase Auth로 계정 생성 (메타데이터에 이름, 학교 저장)
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name: name,
        high_school: highSchool,
      },
      // Supabase가 인증 이메일을 자동 발송함
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });

  if (error) throw error;
  return data;
}

/** 로그인 */
export async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

/** 로그아웃 */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/** 현재 로그인된 사용자 가져오기 */
export async function getCurrentUser() {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // profiles 테이블에서 추가 정보 가져오기
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: user.email,
    emailVerified: user.email_confirmed_at !== null,
    name: profile?.name || user.user_metadata?.name || "",
    highSchool: profile?.high_school_name || user.user_metadata?.high_school || "",
  };
}

/** 이메일 인증 재발송 */
export async function resendVerificationEmail(email) {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
  });
  if (error) throw error;
}

// ─── 3. 고등학교 목록 ───

export async function getHighSchools() {
  const { data, error } = await supabase
    .from("high_schools")
    .select("id, name, region")
    .order("name");

  if (error) throw error;
  return data;
}

// ─── 4. 과목 / 세부과목 ───

export async function getSubjects() {
  const { data, error } = await supabase
    .from("subjects")
    .select(`
      id, name, name_en, display_order,
      sub_subjects ( id, name, display_order )
    `)
    .order("display_order");

  if (error) throw error;

  // sub_subjects도 정렬
  return data.map((s) => ({
    ...s,
    sub_subjects: (s.sub_subjects || []).sort(
      (a, b) => a.display_order - b.display_order
    ),
  }));
}

// ─── 5. 시험 목록 ───

export async function getExams(subSubjectId) {
  const { data, error } = await supabase
    .from("exams")
    .select("*")
    .eq("sub_subject_id", subSubjectId)
    .eq("is_active", true)
    .order("year", { ascending: false })
    .order("month", { ascending: true });

  if (error) throw error;
  return data;
}

/** 시험 1개 상세 조회 */
export async function getExamById(examId) {
  const { data, error } = await supabase
    .from("exams")
    .select(`
      *,
      sub_subjects (
        name,
        subjects ( name, name_en )
      )
    `)
    .eq("id", examId)
    .single();

  if (error) throw error;
  return data;
}

// ─── 6. 문제 (정답 포함) ───

export async function getQuestions(examId) {
  const { data, error } = await supabase
    .from("questions")
    .select("*")
    .eq("exam_id", examId)
    .order("question_number");

  if (error) throw error;
  return data;
}

// ─── 7. 답안 제출 및 채점 ───

export async function submitAnswers({ userId, examId, answers, timeSpent }) {
  // answers = { 1: "3", 2: "5", 16: "42", ... }

  // 정답 가져오기
  const questions = await getQuestions(examId);

  let correctCount = 0;
  const answerRows = [];

  questions.forEach((q) => {
    const userAnswer = answers[q.question_number] || null;
    const isCorrect = userAnswer === q.correct_answer;
    if (isCorrect) correctCount++;

    answerRows.push({
      user_id: userId,
      exam_id: examId,
      question_number: q.question_number,
      user_answer: userAnswer,
      is_correct: isCorrect,
    });
  });

  // 기존 답안 삭제 후 새로 삽입 (재시험 대비)
  await supabase
    .from("user_answers")
    .delete()
    .eq("user_id", userId)
    .eq("exam_id", examId);

  const { error: answerError } = await supabase
    .from("user_answers")
    .insert(answerRows);

  if (answerError) throw answerError;

  // 시험 결과 저장
  const totalScore = Math.round((correctCount / questions.length) * 100);

  const { error: resultError } = await supabase.from("exam_results").insert({
    user_id: userId,
    exam_id: examId,
    total_score: totalScore,
    total_questions: questions.length,
    correct_count: correctCount,
    wrong_count: questions.length - correctCount,
    time_spent: timeSpent,
  });

  if (resultError) throw resultError;

  return {
    score: totalScore,
    correct: correctCount,
    total: questions.length,
    wrong: questions.length - correctCount,
  };
}

// ─── 8. 시험 결과 조회 ───

export async function getMyResults(userId) {
  const { data, error } = await supabase
    .from("exam_results")
    .select(`
      *,
      exams (
        title, year, exam_type,
        sub_subjects ( name, subjects ( name ) )
      )
    `)
    .eq("user_id", userId)
    .order("submitted_at", { ascending: false });

  if (error) throw error;
  return data;
}

// ─── 9. Auth 상태 변화 리스너 ───

export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
}
