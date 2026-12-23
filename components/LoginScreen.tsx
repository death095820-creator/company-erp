"use client";
import { useState } from "react";
import { useAppStore } from "@/lib/store";
import { ArrowRight, LockKey, User as UserIcon, ShieldCheck } from "@phosphor-icons/react";

export function LoginScreen() {
  const login = useAppStore((s) => s.login);
  const register = useAppStore((s) => s.register);
  const loginDemo = useAppStore((s) => s.loginDemo);

  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  function submit() {
    setError("");
    const res =
      mode === "login" ? login(username, password) : register(name, username, password);
    if (!res.ok) setError(res.error || "操作失敗");
  }

  return (
    <div className="min-h-[100dvh] bg-[#0e1a15] grid lg:grid-cols-[1.05fr_1fr]">
      {/* 左側品牌區 */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 overflow-hidden bg-[#0b1510]">
        <div
          className="absolute inset-0 opacity-[0.55]"
          style={{
            background:
              "radial-gradient(900px 480px at 15% 12%, rgba(31,111,79,0.55), transparent 62%), radial-gradient(700px 420px at 92% 88%, rgba(217,184,74,0.18), transparent 60%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #e8efe6 1px, transparent 1px), linear-gradient(to bottom, #e8efe6 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <Mark />
            <div className="leading-tight">
              <div className="font-[var(--font-heading)] font-bold text-[#d9b84a] text-[17px] tracking-wide">
                流水帳 ERP
              </div>
              <div className="text-[11px] text-[#8ba396] mt-0.5">多帳本 · 多帳戶 · 離線備份</div>
            </div>
          </div>
        </div>

        <div className="relative">
          <h1 className="font-[var(--font-heading)] font-bold text-[44px] leading-[1.1] text-[#e8efe6] tracking-tight">
            一本一本記清楚，
            <br />
            <span className="text-[#d9b84a]">帳目自己會說話。</span>
          </h1>
          <p className="mt-5 text-[#8ba396] text-[15px] leading-relaxed max-w-[46ch]">
            個人帳與店面帳分開記，每家銀行、每個錢包各自結餘。月報表、年匯總表一鍵匯出 CSV，資料完整存在你的瀏覽器裡。
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3 max-w-[520px]">
            {[
              { k: "多帳本", v: "帳本切換" },
              { k: "多帳戶", v: "自動彙總" },
              { k: "離線備份", v: "JSON 搬移" },
            ].map((it) => (
              <div key={it.k} className="rounded-lg border border-[#23382d] bg-[#12211a]/80 px-4 py-3">
                <div className="text-[#e8efe6] text-sm font-semibold">{it.k}</div>
                <div className="text-[11px] text-[#8ba396] mt-1">{it.v}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-[12px] text-[#6e877a]">
          本機示範登入：帳號資料存在此裝置瀏覽器，並非真實伺服器驗證。
        </div>
      </div>

      {/* 右側表單 */}
      <div className="flex items-center justify-center p-6 sm:p-10 bg-[#f3f5f2]">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <Mark />
            <div className="font-[var(--font-heading)] font-bold text-[#16211c] text-[17px]">
              流水帳 ERP
            </div>
          </div>

          <h2 className="font-[var(--font-heading)] font-bold text-[26px] text-[#16211c] tracking-tight">
            {mode === "login" ? "登入你的帳本" : "建立新帳號"}
          </h2>
          <p className="text-sm text-[#6b7a72] mt-2 mb-6">
            {mode === "login"
              ? "登入後即可看到自己的帳本與交易資料。"
              : "帳號資料僅存在這台裝置的瀏覽器，密碼也只在這裡比對。"}
          </p>

          <div className="rounded-xl bg-white border border-[#e1e7e0] shadow-[0_1px_3px_rgba(22,33,28,0.06)] p-6">
            <div className="inline-flex rounded-lg border border-[#d5ded7] overflow-hidden mb-5 text-sm">
              <button
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`px-4 py-2 font-medium transition-colors ${
                  mode === "login" ? "bg-[#1f6f4f] text-white" : "bg-white text-[#6b7a72] hover:text-[#16211c]"
                }`}
              >
                登入
              </button>
              <button
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className={`px-4 py-2 font-medium transition-colors ${
                  mode === "register" ? "bg-[#1f6f4f] text-white" : "bg-white text-[#6b7a72] hover:text-[#16211c]"
                }`}
              >
                註冊新帳號
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
              className="space-y-4"
            >
              {mode === "register" && (
                <label className="block">
                  <span className="block text-xs text-[#6b7a72] mb-1.5">名稱</span>
                  <div className="relative">
                    <UserIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa8a0]" />
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="例如：陳記帳"
                      className="ctl pl-9"
                    />
                  </div>
                </label>
              )}

              <label className="block">
                <span className="block text-xs text-[#6b7a72] mb-1.5">帳號</span>
                <div className="relative">
                  <UserIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa8a0]" />
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="demo"
                    autoComplete="username"
                    className="ctl pl-9"
                  />
                </div>
              </label>

              <label className="block">
                <span className="block text-xs text-[#6b7a72] mb-1.5">密碼</span>
                <div className="relative">
                  <LockKey size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa8a0]" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    className="ctl pl-9"
                  />
                </div>
              </label>

              {error && (
                <div className="rounded-md bg-[#c0392b]/8 border border-[#e3b6b1] text-[#c0392b] text-sm px-3 py-2">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-md bg-[#1f6f4f] text-white font-semibold text-sm py-2.5 hover:bg-[#1a5c41] transition-colors"
              >
                {mode === "login" ? "登入" : "註冊並登入"}
                <ArrowRight size={15} weight="bold" />
              </button>
            </form>

            <div className="flex items-center gap-3 my-5">
              <span className="h-px flex-1 bg-[#e1e7e0]" />
              <span className="text-[11px] text-[#9aa8a0]">或是</span>
              <span className="h-px flex-1 bg-[#e1e7e0]" />
            </div>

            <button
              onClick={() => loginDemo()}
              className="w-full flex items-center justify-center gap-2 rounded-md border border-[#d5ded7] bg-[#f8faf8] text-[#1f6f4f] font-medium text-sm py-2.5 hover:border-[#1f6f4f] transition-colors"
            >
              <ShieldCheck size={16} weight="bold" />
              使用示範帳號（demo / demo1234）
            </button>

            <div className="mt-5 rounded-lg bg-[#f8faf8] border border-[#e1e7e0] px-4 py-3 text-[12px] text-[#6b7a72] leading-relaxed">
              內建示範帳號：
              <span className="font-mono text-[#16211c]">demo / demo1234</span>（示範使用者）、
              <span className="font-mono text-[#16211c]">admin / admin123</span>（管理者）。
              <br />
              每個帳號的帳本與交易互相獨立。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Mark() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden>
      <rect x="3" y="3" width="30" height="30" rx="8" fill="#12211a" stroke="#d9b84a" strokeWidth="1.2" />
      <line x1="18" y1="8" x2="18" y2="28" stroke="#2f4a3c" strokeWidth="1.2" />
      <line x1="8" y1="13" x2="15" y2="13" stroke="#d9b84a" strokeWidth="1.2" />
      <line x1="8" y1="18" x2="15" y2="18" stroke="#d9b84a" strokeWidth="1.2" />
      <line x1="8" y1="23" x2="15" y2="23" stroke="#d9b84a" strokeWidth="1.2" />
      <line x1="21" y1="13" x2="28" y2="13" stroke="#d9b84a" strokeWidth="1.2" />
      <line x1="21" y1="18" x2="28" y2="18" stroke="#d9b84a" strokeWidth="1.2" />
      <line x1="21" y1="23" x2="28" y2="23" stroke="#d9b84a" strokeWidth="1.2" />
    </svg>
  );
}
