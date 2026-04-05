// pages/signup.js
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { signUp, getHighSchools } from "../lib/eduparker";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "", email: "", password: "", confirmPassword: "", school: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [schools, setSchools] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  // 고등학교 목록 DB에서 로드
  useEffect(() => {
    getHighSchools()
      .then(setSchools)
      .catch(() => {
        // DB 연결 전 폴백 데이터
        setSchools([
          { id: 1, name: "신목고등학교" }, { id: 2, name: "경기고등학교" },
          { id: 3, name: "서울고등학교" }, { id: 4, name: "한성고등학교" },
          { id: 5, name: "세화고등학교" }, { id: 6, name: "중동고등학교" },
          { id: 7, name: "대원외국어고등학교" }, { id: 8, name: "한영외국어고등학교" },
          { id: 9, name: "서울과학고등학교" }, { id: 10, name: "한성과학고등학교" },
          { id: 11, name: "민족사관고등학교" }, { id: 12, name: "상산고등학교" },
          { id: 13, name: "하나고등학교" }, { id: 14, name: "용인외국어고등학교" },
          { id: 15, name: "대일외국어고등학교" }, { id: 16, name: "이화여자고등학교" },
        ]);
      });
  }, []);

  const filteredSchools = schools.filter((s) => s.name.includes(searchTerm));

  const handleSignup = async () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "이름을 입력하세요.";
    if (!form.email.includes("@")) errs.email = "유효한 이메일 주소를 입력하세요.";
    if (form.password.length < 6) errs.password = "비밀번호는 6자리 이상이어야 합니다.";
    if (form.password !== form.confirmPassword) errs.confirmPassword = "비밀번호가 일치하지 않습니다.";
    if (!form.school) errs.school = "출신 고등학교를 선택하세요.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      await signUp({
        email: form.email,
        password: form.password,
        name: form.name,
        highSchool: form.school,
      });
      setSuccess(true);
    } catch (err) {
      setErrors({ general: err.message || "회원가입에 실패했습니다." });
    } finally {
      setLoading(false);
    }
  };

  // 가입 성공 → 이메일 인증 안내
  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4"
           style={{ background: "linear-gradient(135deg, #f8f0f4 0%, #f0f2f5 50%, #f0e8f0 100%)" }}>
        <div className="bg-white rounded-2xl p-12 w-full max-w-md shadow-lg text-center">
          <div className="text-5xl mb-4">📧</div>
          <h2 className="text-xl font-bold mb-3">이메일 인증을 확인하세요</h2>
          <p className="text-gray-500 text-sm mb-6 leading-relaxed">
            <strong>{form.email}</strong>로 인증 메일을 발송했습니다.<br />
            메일의 인증 링크를 클릭하면 가입이 완료됩니다.
          </p>
          <button
            onClick={() => router.push("/login")}
            className="w-full py-3 rounded-lg text-white font-bold text-sm"
            style={{ background: "var(--primary)" }}
          >
            로그인 페이지로 이동
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8"
         style={{ background: "linear-gradient(135deg, #f8f0f4 0%, #f0f2f5 50%, #f0e8f0 100%)" }}>
      <div className="bg-white rounded-2xl p-10 w-full max-w-lg shadow-lg">
        <h1 className="text-center text-3xl font-extrabold mb-6"
            style={{ fontFamily: "Outfit, sans-serif", color: "var(--primary)" }}>
          EduParkers
        </h1>
        <h2 className="text-center text-xl font-bold mb-6">회원가입</h2>

        {errors.general && (
          <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 text-center">
            {errors.general}
          </div>
        )}

        {/* 이름 */}
        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-500 mb-1">이름</label>
          <input
            placeholder="홍길동"
            className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition
              ${errors.name ? "border-red-400" : "border-gray-200 focus:border-pink-500"}`}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
        </div>

        {/* 이메일 */}
        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-500 mb-1">이메일 주소 (아이디)</label>
          <input
            type="email"
            placeholder="example@email.com"
            className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition
              ${errors.email ? "border-red-400" : "border-gray-200 focus:border-pink-500"}`}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
        </div>

        {/* 비밀번호 */}
        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-500 mb-1">비밀번호 (6자리 이상)</label>
          <input
            type="password"
            placeholder="••••••"
            className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition
              ${errors.password ? "border-red-400" : "border-gray-200 focus:border-pink-500"}`}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
        </div>

        {/* 비밀번호 확인 */}
        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-500 mb-1">비밀번호 확인</label>
          <input
            type="password"
            placeholder="••••••"
            className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition
              ${errors.confirmPassword ? "border-red-400" : "border-gray-200 focus:border-pink-500"}`}
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />
          {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
        </div>

        {/* 고등학교 선택 */}
        <div className="mb-6">
          <label className="block text-sm font-semibold text-gray-500 mb-1">출신 고등학교</label>
          <input
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none mb-2 focus:border-pink-500"
            placeholder="학교 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <div className="max-h-44 overflow-y-auto border border-gray-200 rounded-lg p-2">
            {filteredSchools.map((school) => (
              <div
                key={school.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer hover:bg-pink-50 text-sm"
                onClick={() => setForm({ ...form, school: school.name })}
              >
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0
                  ${form.school === school.name ? "border-pink-600" : "border-gray-300"}`}>
                  {form.school === school.name && (
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--primary)" }} />
                  )}
                </div>
                <span>{school.name}</span>
              </div>
            ))}
            {filteredSchools.length === 0 && (
              <p className="text-center text-gray-400 text-sm py-4">검색 결과가 없습니다</p>
            )}
          </div>
          {errors.school && <p className="text-red-500 text-xs mt-1">{errors.school}</p>}
        </div>

        {/* 가입 버튼 */}
        <button
          onClick={handleSignup}
          disabled={loading}
          className="w-full py-3.5 rounded-lg text-white font-bold text-sm transition hover:opacity-90 disabled:opacity-50"
          style={{ background: "var(--primary)" }}
        >
          {loading ? "가입 처리 중..." : "회원가입"}
        </button>

        <p className="text-center text-sm text-gray-400 mt-5">
          이미 계정이 있으신가요?{" "}
          <span
            className="font-semibold cursor-pointer"
            style={{ color: "var(--primary)" }}
            onClick={() => router.push("/login")}
          >
            로그인
          </span>
        </p>
      </div>
    </div>
  );
}
