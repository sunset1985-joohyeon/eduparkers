// pages/index.js
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import {
  getCurrentUser,
  signOut,
  getSubjects,
  getExams,
  resendVerificationEmail,
} from "../lib/eduparker";

export default function MainPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState([]);
  const [activeSubject, setActiveSubject] = useState(0);
  const [activeSub, setActiveSub] = useState(0);
  const [exams, setExams] = useState([]);
  const [examsLoading, setExamsLoading] = useState(false);

  // 인증 확인
  useEffect(() => {
    getCurrentUser()
      .then((u) => {
        if (!u) {
          router.push("/login");
          return;
        }
        setUser(u);
      })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, []);

  // 과목 로드
  useEffect(() => {
    getSubjects()
      .then(setSubjects)
      .catch(console.error);
  }, []);

  // 시험 목록 로드
  useEffect(() => {
    if (subjects.length === 0) return;
    const sub = subjects[activeSubject];
    if (!sub || !sub.sub_subjects || sub.sub_subjects.length === 0) return;

    const subSubject = sub.sub_subjects[activeSub] || sub.sub_subjects[0];
    setExamsLoading(true);
    getExams(subSubject.id)
      .then(setExams)
      .catch(console.error)
      .finally(() => setExamsLoading(false));
  }, [subjects, activeSubject, activeSub]);

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  const handleResendEmail = async () => {
    try {
      await resendVerificationEmail(user.email);
      alert("인증 메일을 재발송했습니다. 이메일을 확인해주세요.");
    } catch {
      alert("메일 발송에 실패했습니다. 잠시 후 다시 시도해주세요.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-gray-400">로딩 중...</div>
      </div>
    );
  }

  if (!user) return null;

  const subject = subjects[activeSubject];
  const subName = subject?.sub_subjects?.[activeSub]?.name || "";

  // 연도별 그룹핑
  const years = [...new Set(exams.map((e) => e.year))].sort((a, b) => b - a);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      {/* 이메일 미인증 배너 */}
      {!user.emailVerified && (
        <div className="bg-yellow-50 border-b border-yellow-300 py-3 px-4 text-center text-sm flex items-center justify-center gap-3">
          <span>📧 이메일 인증이 필요합니다. 인증 메일을 확인해주세요.</span>
          <button
            onClick={handleResendEmail}
            className="bg-yellow-400 px-4 py-1 rounded-full text-xs font-semibold hover:bg-yellow-500 transition"
          >
            인증 메일 재발송
          </button>
        </div>
      )}

      {/* 헤더 */}
      <header className="bg-white border-b border-gray-200 px-8 sticky top-0 z-50">
        <div className="flex items-center justify-between h-16">
          <h1 className="text-2xl font-extrabold cursor-pointer"
              style={{ fontFamily: "Outfit, sans-serif", color: "var(--primary)" }}>
            EduParkers
          </h1>
          <div className="flex items-center gap-3">
            <span className="font-semibold text-sm">{user.name}</span>
            <span className="text-white text-xs font-semibold px-3 py-1 rounded-full"
                  style={{ background: "var(--primary)" }}>
              {user.highSchool}
            </span>
            <button
              onClick={handleLogout}
              className="border border-gray-200 px-4 py-1.5 rounded-lg text-sm hover:border-pink-500 hover:text-pink-600 transition"
            >
              로그아웃
            </button>
          </div>
        </div>

        {/* 과목 탭 */}
        <nav className="flex gap-0 overflow-x-auto">
          {subjects.map((s, i) => (
            <div
              key={s.id}
              className={`px-5 py-2.5 text-sm cursor-pointer border-b-2 transition whitespace-nowrap
                ${activeSubject === i
                  ? "text-pink-600 border-pink-600 font-bold"
                  : "text-gray-400 border-transparent hover:text-pink-500 font-medium"
                }`}
              onClick={() => { setActiveSubject(i); setActiveSub(0); }}
            >
              {s.name} ({s.name_en})
            </div>
          ))}
        </nav>
      </header>

      {/* 세부과목 탭 */}
      {subject && (
        <div className="flex justify-center gap-2.5 py-4" style={{ background: "var(--bg)" }}>
          {subject.sub_subjects.map((sub, i) => (
            <button
              key={sub.id}
              className={`px-5 py-2 rounded-full border text-sm font-medium transition
                ${activeSub === i
                  ? "bg-pink-600 text-white border-pink-600"
                  : "bg-white text-gray-600 border-gray-200 hover:border-pink-500 hover:text-pink-500"
                }`}
              onClick={() => setActiveSub(i)}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {/* 메인 컨텐츠 */}
      <main className="flex-1 max-w-5xl mx-auto px-6 pb-16 w-full">
        <h2 className="text-center text-2xl font-bold mt-6 mb-1">
          {subject?.name} <span className="text-gray-400 font-normal">＞</span> {subName}
        </h2>
        <div className="w-14 h-0.5 mx-auto mb-10 rounded" style={{ background: "var(--primary)" }} />

        {examsLoading ? (
          <div className="text-center text-gray-400 py-20">시험 목록 로딩 중...</div>
        ) : exams.length === 0 ? (
          <div className="text-center text-gray-400 py-20">등록된 시험이 없습니다.</div>
        ) : (
          years.map((year) => (
            <div key={year} className="mb-12">
              {/* 연도 라벨 */}
              <div className="flex items-center gap-4 justify-center mb-6">
                <div className="flex-1 h-px bg-gray-200 max-w-28" />
                <h3 className="text-xl font-bold">{year}학년도</h3>
                <div className="flex-1 h-px bg-gray-200 max-w-28" />
              </div>

              {/* 시험 카드 그리드 */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {exams
                  .filter((e) => e.year === year)
                  .map((exam) => (
                    <div
                      key={exam.id}
                      className={`bg-white rounded-2xl p-7 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col items-center text-center
                        ${exam.exam_type === "CSAT" ? "border-2 border-pink-500" : "border-2 border-transparent"}`}
                    >
                      <span className="text-xs font-bold tracking-widest mb-3"
                            style={{ fontFamily: "Outfit", color: "var(--primary)" }}>
                        {exam.exam_type === "CSAT" ? "CSAT" : "MOCK EXAM"}
                      </span>
                      <h4 className="text-base font-semibold leading-relaxed mb-5 min-h-[48px] whitespace-pre-line">
                        {exam.title}
                      </h4>
                      <button
                        onClick={() => router.push(`/exam/${exam.id}`)}
                        className="w-full py-3 border border-gray-200 rounded-lg text-sm font-semibold hover:bg-pink-600 hover:text-white hover:border-pink-600 transition mt-auto"
                      >
                        응시하기
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
