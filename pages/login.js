// pages/login.js
import { useState } from "react";
import { useRouter } from "next/router";
import { signIn } from "../lib/eduparker";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const errs = {};
    if (!email.includes("@")) errs.email = "유효한 이메일 주소를 입력하세요.";
    if (password.length < 6) errs.password = "비밀번호는 6자리 이상이어야 합니다.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      await signIn({ email, password });
      router.push("/");
    } catch (err) {
      setErrors({ general: "이메일 또는 비밀번호가 올바르지 않습니다." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
         style={{ background: "linear-gradient(135deg, #f8f0f4 0%, #f0f2f5 50%, #f0e8f0 100%)" }}>
      <div className="bg-white rounded-2xl p-12 w-full max-w-md shadow-lg">
        {/* 로고 */}
        <h1 className="text-center text-3xl font-extrabold mb-8"
            style={{ fontFamily: "Outfit, sans-serif", color: "var(--primary)" }}>
          EduParkers
        </h1>
        <h2 className="text-center text-xl font-bold mb-7">로그인</h2>

        {errors.general && (
          <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 text-center">
            {errors.general}
          </div>
        )}

        {/* 이메일 */}
        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-500 mb-1">이메일 주소</label>
          <input
            type="email"
            placeholder="example@email.com"
            className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition
              ${errors.email ? "border-red-400" : "border-gray-200 focus:border-pink-500"}`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          />
          {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
        </div>

        {/* 비밀번호 */}
        <div className="mb-6">
          <label className="block text-sm font-semibold text-gray-500 mb-1">비밀번호</label>
          <input
            type="password"
            placeholder="6자리 이상"
            className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition
              ${errors.password ? "border-red-400" : "border-gray-200 focus:border-pink-500"}`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          />
          {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
        </div>

        {/* 로그인 버튼 */}
        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full py-3.5 rounded-lg text-white font-bold text-sm transition hover:opacity-90 disabled:opacity-50"
          style={{ background: "var(--primary)" }}
        >
          {loading ? "로그인 중..." : "로그인"}
        </button>

        {/* 회원가입 링크 */}
        <p className="text-center text-sm text-gray-400 mt-5">
          계정이 없으신가요?{" "}
          <span
            className="font-semibold cursor-pointer"
            style={{ color: "var(--primary)" }}
            onClick={() => router.push("/signup")}
          >
            회원가입
          </span>
        </p>
      </div>
    </div>
  );
}
