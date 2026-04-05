// pages/exam/[id].js
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import {
  getCurrentUser,
  getExamById,
  getQuestions,
  submitAnswers,
} from "../../lib/eduparker";

// ─── Timer 컴포넌트 ───
function Timer({ initialMinutes, onTimeUp, onTick }) {
  const [seconds, setSeconds] = useState(initialMinutes * 60);
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          onTimeUp?.();
          return 0;
        }
        onTick?.(prev - 1);
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const isWarning = seconds < 300; // 5분 미만 경고

  return (
    <div
      className={`font-bold text-2xl tracking-wider ${isWarning ? "text-red-500 timer-warning" : ""}`}
      style={{ fontFamily: "Outfit", color: isWarning ? undefined : "var(--primary)" }}
    >
      {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
    </div>
  );
}

// ─── 객관식 OMR ───
function OMRMultipleChoice({ questions, answers, onAnswer }) {
  return (
    <div className="grid grid-cols-3 border-2 border-pink-500 rounded-b-lg overflow-hidden">
      {questions.map((q) => (
        <div
          key={q.question_number}
          className="flex items-center gap-1 px-2 py-1.5 border-b border-r"
          style={{ borderColor: "rgba(214,0,110,0.15)" }}
        >
          <span className="font-bold text-sm min-w-6 text-center" style={{ color: "var(--primary)" }}>
            {q.question_number}
          </span>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((opt) => (
              <div
                key={opt}
                className={`mc-bubble ${answers[q.question_number] === String(opt) ? "selected" : ""}`}
                onClick={() => onAnswer(q.question_number, String(opt))}
              >
                {"①②③④⑤"[opt - 1]}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── 단답형 OMR ───
function OMRShortAnswer({ questions, answers, onAnswer }) {
  return (
    <div className={`grid border-2 border-pink-500 overflow-hidden ${questions.length <= 2 ? "grid-cols-2" : "grid-cols-5"}`}
         style={{ borderTop: "none" }}>
      {questions.map((q) => {
        const currentVal = answers[q.question_number] || "";
        const digits = currentVal.padStart(3, " ").split("");
        return (
          <div key={q.question_number} className="border-r" style={{ borderColor: "rgba(214,0,110,0.15)" }}>
            {/* 헤더 */}
            <div className="text-center py-2 border-b" style={{ background: "rgba(214,0,110,0.08)", borderColor: "rgba(214,0,110,0.15)" }}>
              <div className="font-bold text-base" style={{ color: "var(--primary)" }}>{q.question_number}</div>
              <div className="flex justify-center gap-1 text-[10px] text-gray-400">
                <span>백</span><span>십</span><span>일</span>
              </div>
            </div>
            {/* 숫자 버블 */}
            <div className="flex flex-col items-center py-1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                <div key={digit} className="flex gap-0.5 py-px">
                  {[0, 1, 2].map((pos) => {
                    const isSelected = digits[pos] === String(digit);
                    return (
                      <div
                        key={pos}
                        className={`sa-bubble ${isSelected ? "selected" : ""}`}
                        onClick={() => {
                          const newDigits = [...digits];
                          newDigits[pos] = isSelected ? " " : String(digit);
                          onAnswer(q.question_number, newDigits.join("").trim());
                        }}
                      >
                        {digit}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── 시험 응시 페이지 ───
export default function ExamPage() {
  const router = useRouter();
  const { id } = router.query;

  const [user, setUser] = useState(null);
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [zoom, setZoom] = useState(100);
  const [pencilOn, setPencilOn] = useState(false);
  const timeSpentRef = useRef(0);

  // 데이터 로드
  useEffect(() => {
    if (!id) return;

    Promise.all([getCurrentUser(), getExamById(Number(id)), getQuestions(Number(id))])
      .then(([u, e, q]) => {
        if (!u) { router.push("/login"); return; }
        setUser(u);
        setExam(e);
        setQuestions(q);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleAnswer = (num, val) => {
    setAnswers((prev) => {
      if (prev[num] === val) {
        const next = { ...prev };
        delete next[num];
        return next;
      }
      return { ...prev, [num]: val };
    });
  };

  const handleSubmit = async () => {
    if (submitting) return;

    const answered = Object.keys(answers).length;
    const total = questions.length;
    if (answered < total) {
      const ok = confirm(`${total - answered}문항이 미답입니다. 제출하시겠습니까?`);
      if (!ok) return;
    }

    setSubmitting(true);
    try {
      const timeLimit = (exam?.time_limit || 100) * 60;
      const spent = timeLimit - timeSpentRef.current;

      const res = await submitAnswers({
        userId: user.id,
        examId: Number(id),
        answers,
        timeSpent: spent > 0 ? spent : 0,
      });
      setResult(res);
    } catch (err) {
      console.error(err);
      alert("제출에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-gray-400">시험지 로딩 중...</div>
      </div>
    );
  }

  if (!exam || !user) return null;

  // 문제 분류
  const mcCommon = questions.filter((q) => q.question_type === "multiple_choice" && q.section === "공통");
  const saCommon = questions.filter((q) => q.question_type === "short_answer" && q.section === "공통");
  const mcSelect = questions.filter((q) => q.question_type === "multiple_choice" && q.section === "선택");
  const saSelect = questions.filter((q) => q.question_type === "short_answer" && q.section === "선택");

  const examLabel = exam.exam_type === "CSAT"
    ? `${exam.year} CSAT`
    : `${exam.year} ${exam.month}월 모의평가`;

  const subjectName = exam.sub_subjects?.subjects?.name || "수학";

  return (
    <div className="min-h-screen flex flex-col">
      {/* 헤더 */}
      <header className="bg-white border-b border-gray-200 px-8 sticky top-0 z-50">
        <div className="flex items-center justify-between h-14">
          <h1
            className="text-xl font-extrabold cursor-pointer"
            style={{ fontFamily: "Outfit", color: "var(--primary)" }}
            onClick={() => router.push("/")}
          >
            EduParkers
          </h1>
          <div className="flex items-center gap-3">
            <span className="font-semibold text-sm">{user.name}</span>
            <span className="text-white text-xs font-semibold px-3 py-1 rounded-full"
                  style={{ background: "var(--primary)" }}>
              {user.highSchool}
            </span>
          </div>
        </div>
      </header>

      {/* 시험 영역: 좌=PDF / 우=OMR */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_400px]" style={{ height: "calc(100vh - 56px)" }}>

        {/* ── 왼쪽: PDF 시험지 ── */}
        <div className="bg-gray-800 overflow-y-auto p-5">
          {/* PDF 컨트롤 */}
          <div className="sticky top-0 z-10 flex items-center gap-3 px-4 py-2 rounded-lg mb-4"
               style={{ background: "rgba(30,30,40,0.95)", backdropFilter: "blur(10px)" }}>
            <button className="text-white text-lg px-2 hover:bg-white/10 rounded"
                    onClick={() => setZoom((z) => Math.max(50, z - 10))}>−</button>
            <span className="text-white text-sm font-medium">{zoom}%</span>
            <button className="text-white text-lg px-2 hover:bg-white/10 rounded"
                    onClick={() => setZoom((z) => Math.min(200, z + 10))}>+</button>
            <button
              className={`text-white text-sm px-3 py-1 rounded-full ml-2 ${pencilOn ? "bg-pink-600" : ""}`}
              onClick={() => setPencilOn(!pencilOn)}
            >
              ✏️ 필기 {pencilOn ? "ON" : "OFF"}
            </button>
          </div>

          {/* 시험지 (PDF URL이 있으면 iframe, 없으면 샘플) */}
          <div style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}>
            {exam.pdf_url ? (
              <iframe
                src={exam.pdf_url}
                className="w-full bg-white rounded"
                style={{ height: "calc(100vh - 140px)", minHeight: 800 }}
                title="시험지"
              />
            ) : (
              /* 샘플 시험지 UI */
              [1, 2].map((page) => (
                <div key={page} className="bg-white rounded mb-4 p-8 text-sm leading-7" style={{ minHeight: 600 }}>
                  <div className="flex justify-between items-center border-b-2 border-gray-800 pb-3 mb-6">
                    <div className="flex items-center gap-3">
                      <span className="border border-gray-800 px-2 py-0.5 text-xs rounded">제2교시</span>
                      <h2 className="text-xl font-extrabold">{subjectName} 영역</h2>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="border border-gray-500 px-2 py-0.5 text-xs rounded">홀수형</span>
                      <div className="w-7 h-7 bg-gray-800 text-white flex items-center justify-center text-sm font-bold">
                        {page}
                      </div>
                    </div>
                  </div>
                  {page === 1 && (
                    <p className="text-center text-gray-500 text-xs mb-5">
                      {exam.year}학년도 대학수학능력시험 문제지
                    </p>
                  )}
                  <div className="text-gray-400 text-center py-20">
                    <p className="text-base mb-2">📄 시험지 PDF가 여기에 표시됩니다</p>
                    <p className="text-xs">
                      Supabase Storage에 PDF를 업로드하고<br />
                      exams 테이블의 pdf_url 컬럼에 URL을 저장하세요
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── 오른쪽: OMR 답안지 ── */}
        <div className="bg-white border-l border-gray-200 flex flex-col overflow-hidden">
          {/* OMR 헤더: 시험명 + 타이머 */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 sticky top-0 z-10 bg-white">
            <span className="font-bold text-base tracking-wide" style={{ fontFamily: "Outfit" }}>
              {examLabel}
            </span>
            <Timer
              initialMinutes={exam.time_limit || 100}
              onTimeUp={handleSubmit}
              onTick={(s) => { timeSpentRef.current = s; }}
            />
          </div>

          {/* 교시 안내 */}
          <div className="text-center py-2.5 text-white font-bold text-sm tracking-widest"
               style={{ background: "var(--primary)" }}>
            ② 교시 {subjectName} 영역
          </div>

          {/* OMR 본문 */}
          <div className="flex-1 overflow-y-auto px-5 py-4">

            {/* 공통 객관식 */}
            {mcCommon.length > 0 && (
              <div className="mb-6">
                <div className="text-center py-2.5 text-white font-bold text-sm tracking-widest rounded-t-lg"
                     style={{ background: "var(--primary)" }}>
                  공 통 과 목 (객관식 1~{mcCommon[mcCommon.length - 1].question_number}번)
                </div>
                <OMRMultipleChoice questions={mcCommon} answers={answers} onAnswer={handleAnswer} />
              </div>
            )}

            {/* 공통 단답형 */}
            {saCommon.length > 0 && (
              <div className="mb-6">
                <div className="text-center py-2.5 text-white font-bold text-sm tracking-widest rounded-t-lg"
                     style={{ background: "var(--primary)" }}>
                  공 통 단 답 형 ({saCommon[0].question_number}~{saCommon[saCommon.length - 1].question_number}번)
                </div>
                <OMRShortAnswer questions={saCommon} answers={answers} onAnswer={handleAnswer} />
              </div>
            )}

            {/* 선택 영역 */}
            {(mcSelect.length > 0 || saSelect.length > 0) && (
              <div className="mb-6">
                <div className="flex text-center text-white font-bold text-sm tracking-widest rounded-t-lg overflow-hidden"
                     style={{ background: "var(--primary)" }}>
                  <div className="flex-1 py-2.5">선 택 (객관식)</div>
                  <div className="flex-1 py-2.5 border-l border-pink-400">선 택 (단답형)</div>
                </div>
                <div className="grid grid-cols-2 border-2 border-pink-500" style={{ borderTop: "none" }}>
                  <div style={{ borderRight: "1px solid rgba(214,0,110,0.15)" }}>
                    {mcSelect.map((q) => (
                      <div key={q.question_number}
                           className="flex items-center gap-1 px-2 py-1.5 border-b"
                           style={{ borderColor: "rgba(214,0,110,0.15)" }}>
                        <span className="font-bold text-sm min-w-6 text-center" style={{ color: "var(--primary)" }}>
                          {q.question_number}
                        </span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((opt) => (
                            <div
                              key={opt}
                              className={`mc-bubble ${answers[q.question_number] === String(opt) ? "selected" : ""}`}
                              onClick={() => handleAnswer(q.question_number, String(opt))}
                            >
                              {"①②③④⑤"[opt - 1]}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <OMRShortAnswer questions={saSelect} answers={answers} onAnswer={handleAnswer} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 제출 버튼 */}
          <div className="px-5 py-4 border-t border-gray-200 sticky bottom-0 bg-white">
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full py-4 rounded-lg text-white font-bold text-base tracking-wider transition hover:opacity-90 disabled:opacity-50"
              style={{ background: "var(--success)" }}
            >
              {submitting ? "채점 중..." : "시험지 제출 및 채점"}
            </button>
          </div>
        </div>
      </div>

      {/* ── 채점 결과 모달 ── */}
      {result && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000]"
             style={{ backdropFilter: "blur(4px)" }}
             onClick={() => router.push("/")}>
          <div className="bg-white rounded-2xl p-10 max-w-md w-11/12 text-center modal-animate"
               onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-1">채점 결과</h2>
            <p className="text-gray-400 text-sm">{examLabel}</p>

            <div className="my-4" style={{ fontFamily: "Outfit" }}>
              <span className="text-6xl font-extrabold" style={{ color: "var(--primary)" }}>
                {result.score}
              </span>
              <span className="text-2xl font-normal text-gray-400">점</span>
            </div>

            <div className="grid grid-cols-3 gap-4 p-5 rounded-2xl mb-6" style={{ background: "var(--bg)" }}>
              <div className="text-center">
                <div className="text-xs text-gray-400 mb-1">총 문항</div>
                <div className="text-xl font-bold">{result.total}</div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-400 mb-1">정답</div>
                <div className="text-xl font-bold" style={{ color: "var(--success)" }}>{result.correct}</div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-400 mb-1">오답</div>
                <div className="text-xl font-bold" style={{ color: "var(--danger)" }}>{result.wrong}</div>
              </div>
            </div>

            <button
              onClick={() => router.push("/")}
              className="w-full py-3 rounded-lg text-white font-bold text-sm transition hover:opacity-90"
              style={{ background: "var(--primary)" }}
            >
              메인으로 돌아가기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
