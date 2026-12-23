"use client";
import { useEffect, useRef, useState } from "react";
import {
  House, PencilSimple, Calendar, ChartLineUp, Wallet, Bank, Gear, List, CaretDown,
  SignOut, UserCircle, Pencil, Trash, Plus, X, WarningCircle, ArrowsLeftRight, Funnel,
  DownloadSimple, Clock, CheckCircle,
} from "@phosphor-icons/react";
import { useAppStore, activeBookOf, currentUserOf } from "@/lib/store";
import { useActiveBook } from "@/lib/hooks";
import { fmtDateTime } from "@/lib/format";
import { downloadText, handoverFilename } from "@/lib/backup";
import { RedBtn, GhostBtn } from "./ui";

export type PageKey =
  | "dashboard" | "entry" | "monthly" | "yearly" | "category-query" | "balances" | "accounts" | "sync" | "settings";

export const NAV: { key: PageKey; label: string; icon: typeof House; group: string }[] = [
  { key: "dashboard", label: "總覽", icon: House, group: "帳務" },
  { key: "entry", label: "記帳", icon: PencilSimple, group: "帳務" },
  { key: "monthly", label: "月報表", icon: Calendar, group: "報表" },
  { key: "yearly", label: "年匯總表", icon: ChartLineUp, group: "報表" },
  { key: "category-query", label: "分類查詢", icon: Funnel, group: "報表" },
  { key: "balances", label: "銀行與現金餘額", icon: Wallet, group: "報表" },
  { key: "accounts", label: "帳戶管理", icon: Bank, group: "設定" },
  { key: "sync", label: "同步與備份", icon: ArrowsLeftRight, group: "設定" },
  { key: "settings", label: "設定", icon: Gear, group: "設定" },
];

export function AppShell({
  page,
  onNavigate,
  children,
}: {
  page: PageKey;
  onNavigate: (p: PageKey) => void;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bookModal, setBookModal] = useState(false);
  const { book } = useActiveBook();
  const user = useAppStore((s) => currentUserOf(s));
  const setActiveBook = useAppStore((s) => s.setActiveBook);
  const exportBackup = useAppStore((s) => s.exportBackup);
  const markHandoverDone = useAppStore((s) => s.markHandoverDone);
  const [menuOpen, setMenuOpen] = useState(false);
  const [handoverToast, setHandoverToast] = useState("");
  const logout = useAppStore((s) => s.logout);
  const menuRef = useRef<HTMLDivElement>(null);

  const pendingCount = user?.pendingChangesCount ?? 0;
  const lastUpdatedBy = user?.lastUpdatedBy || user?.name || "未知";
  const lastUpdatedAtText = fmtDateTime(user?.lastUpdatedAt);

  useEffect(() => {
    if (!handoverToast) return;
    const id = window.setTimeout(() => setHandoverToast(""), 4500);
    return () => window.clearTimeout(id);
  }, [handoverToast]);

  function handleQuickHandover() {
    const payload = exportBackup("all");
    const filename = handoverFilename(user?.name ?? "使用者", payload.lastUpdatedAt);
    downloadText(filename, JSON.stringify(payload, null, 2));
    markHandoverDone(payload.lastUpdatedAt);
    setHandoverToast(`已匯出交接檔「${filename}」，未交接提醒已清除。`);
  }

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const nav = (
    <SidebarContent
      page={page}
      onNavigate={(p) => { onNavigate(p); setMobileOpen(false); }}
      onManageBooks={() => { setBookModal(true); setMobileOpen(false); }}
      bookName={book.name}
      books={(user?.books ?? []).map((b) => ({ id: b.id, name: b.name }))}
      activeBookId={book.id}
      onSwitchBook={setActiveBook}
    />
  );

  return (
    <div className="min-h-[100dvh] bg-[#f3f5f2]">
      {/* 手機頂列 */}
      <div className="md:hidden sticky top-0 z-30 h-14 bg-[#0e1a15] text-[#e8efe6] flex items-center px-3 gap-3">
        <button aria-label="開啟選單" onClick={() => setMobileOpen(true)} className="text-[#d9b84a] p-1">
          <List size={22} weight="bold" />
        </button>
        <span className="font-[var(--font-heading)] font-semibold text-[#d9b84a] text-[15px]">流水帳 ERP</span>
        <span className="ml-auto text-[12px] text-[#8ba095] truncate max-w-[130px]">{book.name}</span>
      </div>

      <div className="flex">
        <div className="hidden md:block w-[252px] shrink-0">
          <div className="sticky top-0 h-[100dvh]">{nav}</div>
        </div>

        {mobileOpen && (
          <div className="md:hidden fixed inset-0 z-40">
            <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 w-[268px]">{nav}</div>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          {/* 桌機頂列 */}
          <header className="hidden md:flex h-16 items-center justify-between gap-4 px-8 bg-white border-b border-[#e1e7e0] sticky top-0 z-20">
            <div className="flex items-center gap-2 text-sm text-[#6b7a72] min-w-0">
              <span className="text-[#16211c] font-medium">{book.name}</span>
              <span className="text-[#c6d2c9]">／</span>
              <span>{NAV.find((n) => n.key === page)?.label}</span>
            </div>
            <div className="flex items-center gap-3">
              <div
                className="hidden xl:flex items-center gap-1.5 text-[11px] text-[#4b5a52] bg-[#f4f7f4] border border-[#e1e7e0] rounded-full px-3 py-1"
                title={`本機資料最後更新人：${lastUpdatedBy}（${lastUpdatedAtText}）`}
              >
                <Clock size={13} className="text-[#1f6f4f] shrink-0" />
                <span>最後更新：<strong className="text-[#16211c] font-medium">{lastUpdatedBy}</strong></span>
                <span className="text-[#9aa8a0]">·</span>
                <span className="tnum font-mono text-[#6b7a72]">{lastUpdatedAtText}</span>
              </div>
              <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-[#6b7a72] bg-[#eef2ee] border border-[#e1e7e0] rounded-full px-2.5 py-1">
                <i className="w-1.5 h-1.5 rounded-full bg-[#1e8a55]" />
                本機模式
              </span>
              <GhostBtn onClick={logout} size="sm" className="shrink-0">
                <SignOut size={15} /> 登出
              </GhostBtn>
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-[#eef2ee] transition-colors"
                >
                  <Avatar name={user?.name ?? ""} />
                  <span className="text-sm text-[#16211c] font-medium max-w-[120px] truncate">{user?.name}</span>
                  <CaretDown size={13} className="text-[#6b7a72]" />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-56 card p-1.5 z-40">
                    <div className="px-3 py-2 border-b border-[#e1e7e0] mb-1">
                      <div className="text-sm font-medium text-[#16211c] truncate">{user?.name}</div>
                      <div className="text-[11px] text-[#6b7a72] tnum font-mono">@{user?.username}</div>
                    </div>
                    <MenuItem icon={<UserCircle size={16} />} onClick={() => { setMenuOpen(false); logout(); }}>
                      切換帳號（登出）
                    </MenuItem>
                    <MenuItem icon={<SignOut size={16} />} onClick={() => { setMenuOpen(false); logout(); }}>
                      登出
                    </MenuItem>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* 手機使用者列 */}
          <div className="md:hidden flex items-center justify-between gap-3 px-4 py-3 bg-white border-b border-[#e1e7e0]">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar name={user?.name ?? ""} />
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[#16211c] truncate">{user?.name}</div>
                <div className="text-[11px] text-[#6b7a72] tnum truncate">
                  最後更新：{lastUpdatedBy} · {lastUpdatedAtText}
                </div>
              </div>
            </div>
            <GhostBtn onClick={logout} className="shrink-0 !py-1.5 !px-2.5 text-xs">登出</GhostBtn>
          </div>

          {/* 未交接提醒頂部橫幅 */}
          {pendingCount > 0 && (
            <div
              role="status"
              className="bg-[#fff7e6] border-b border-[#e8c670] px-4 md:px-8 py-2.5"
            >
              <div className="max-w-[1240px] mx-auto flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm text-[#6b4d0f] min-w-0">
                  <WarningCircle size={19} weight="fill" className="text-[#c98412] shrink-0" />
                  <span className="leading-snug">
                    <strong className="font-semibold text-[#543b08]">提醒：</strong>
                    目前有尚未存檔交接的變更（
                    <span className="tnum font-mono font-semibold text-[#9a5d07]">{pendingCount}</span> 項異動），記帳結束請記得匯出交接檔
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleQuickHandover}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1f6f4f] hover:bg-[#195a40] text-white text-xs font-medium px-3 py-1.5 shadow-sm transition-colors"
                  >
                    <DownloadSimple size={14} weight="bold" />
                    一鍵匯出交接檔
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("sync")}
                    className="text-xs font-medium text-[#7a5812] hover:text-[#4e3708] underline underline-offset-2 px-1"
                  >
                    前往交接中心
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 一鍵匯出交接成功通知 */}
          {handoverToast && (
            <div className="bg-[#eef8f2] border-b border-[#b9dfc9] px-4 md:px-8 py-2">
              <div className="max-w-[1240px] mx-auto flex items-center justify-between gap-2 text-xs text-[#1a5c41]">
                <span className="flex items-center gap-2">
                  <CheckCircle size={16} weight="fill" className="text-[#1f8a52] shrink-0" />
                  {handoverToast}
                </span>
                <button
                  type="button"
                  onClick={() => setHandoverToast("")}
                  aria-label="關閉提示"
                  className="text-[#4b7a64] hover:text-[#16211c]"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          <main className="flex-1 min-w-0">
            <div className="max-w-[1240px] mx-auto p-4 md:p-8">{children}</div>
          </main>
        </div>
      </div>

      {bookModal && <BookManagerModal onClose={() => setBookModal(false)} />}
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  const initial = name.trim().slice(0, 1) || "？";
  return (
    <span className="w-8 h-8 rounded-full bg-[#1f6f4f] text-white text-[13px] font-semibold flex items-center justify-center shrink-0">
      {initial}
    </span>
  );
}

function MenuItem({
  icon, children, onClick, danger,
}: {
  icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-left transition-colors ${
        danger ? "text-[#c0392b] hover:bg-[#fbeae8]" : "text-[#16211c] hover:bg-[#eef2ee]"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

function SidebarContent({
  page, onNavigate, onManageBooks, bookName, books, activeBookId, onSwitchBook,
}: {
  page: PageKey;
  onNavigate: (p: PageKey) => void;
  onManageBooks: () => void;
  bookName: string;
  books: { id: string; name: string }[];
  activeBookId: string;
  onSwitchBook: (id: string) => void;
}) {
  const groups = Array.from(new Set(NAV.map((n) => n.group)));
  return (
    <aside className="h-full w-full bg-[#0e1a15] text-[#e8efe6] border-r border-[#24382e] flex flex-col overflow-y-auto">
      <div className="px-5 pt-5 pb-4 border-b border-[#24382e]">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-lg bg-[#1f6f4f] flex items-center justify-center shrink-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
              <line x1="12" y1="4" x2="12" y2="20" stroke="#0e1a15" strokeWidth="1.2" />
              <line x1="5" y1="8.5" x2="9.5" y2="8.5" stroke="#d9b84a" strokeWidth="1.3" />
              <line x1="5" y1="12" x2="9.5" y2="12" stroke="#d9b84a" strokeWidth="1.3" />
              <line x1="5" y1="15.5" x2="9.5" y2="15.5" stroke="#d9b84a" strokeWidth="1.3" />
              <line x1="14.5" y1="8.5" x2="19" y2="8.5" stroke="#e8efe6" strokeWidth="1.3" />
              <line x1="14.5" y1="12" x2="19" y2="12" stroke="#e8efe6" strokeWidth="1.3" />
              <line x1="14.5" y1="15.5" x2="19" y2="15.5" stroke="#e8efe6" strokeWidth="1.3" />
            </svg>
          </span>
          <div className="leading-tight">
            <div className="font-[var(--font-heading)] font-semibold text-[#d9b84a] text-[15px] tracking-wide">流水帳 ERP</div>
            <div className="text-[11px] text-[#7a8d82] mt-0.5">繁體中文記帳系統</div>
          </div>
        </div>

        {/* 帳本切換器 */}
        <div className="mt-5">
          <div className="text-[10px] uppercase tracking-wider text-[#6d8377] mb-1.5">目前帳本</div>
          <div className="flex gap-1.5">
            <div className="relative flex-1 min-w-0">
              <select
                value={activeBookId}
                onChange={(e) => onSwitchBook(e.target.value)}
                className="w-full appearance-none bg-[#1b2b23] border border-[#2f4a3c] rounded-lg pl-3 pr-7 py-2 text-sm text-[#e8efe6] outline-none focus:border-[#d9b84a]"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <CaretDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8ba095] pointer-events-none" />
            </div>
            <button
              onClick={onManageBooks}
              aria-label="管理帳本"
              title="管理帳本"
              className="shrink-0 w-9 rounded-lg border border-[#2f4a3c] text-[#d9b84a] hover:bg-[#1b2b23] flex items-center justify-center"
            >
              <Plus size={15} weight="bold" />
            </button>
          </div>
          <div className="text-[11px] text-[#7a8d82] mt-1.5 truncate">{bookName}</div>
        </div>
      </div>

      <nav className="flex-1 py-3 px-2 space-y-4">
        {groups.map((g) => (
          <div key={g}>
            <div className="px-3 pb-1.5 text-[10px] uppercase tracking-wider text-[#6d8377]">{g}</div>
            {NAV.filter((n) => n.group === g).map((item) => {
              const Icon = item.icon;
              const active = page === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => onNavigate(item.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors relative mb-0.5 ${
                    active ? "bg-[#1b2b23] text-[#d9b84a] font-semibold" : "text-[#a9bdb1] hover:text-[#e8efe6] hover:bg-[#16241d]"
                  }`}
                >
                  {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#d9b84a]" />}
                  <Icon size={18} weight={active ? "fill" : "regular"} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-[#24382e] text-[11px] text-[#7a8d82] leading-relaxed">
        <div className="text-[#d9b84a] font-medium mb-1">本機模式</div>
        資料存在這台裝置的瀏覽器，不會自動同步。備份、還原與同步碼請見「同步與備份」。
      </div>
    </aside>
  );
}

function BookManagerModal({ onClose }: { onClose: () => void }) {
  const user = useAppStore((s) => currentUserOf(s));
  const addBook = useAppStore((s) => s.addBook);
  const renameBook = useAppStore((s) => s.renameBook);
  const deleteBook = useAppStore((s) => s.deleteBook);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const books = user?.books ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className="relative card w-full max-w-lg p-6 max-h-[88dvh] overflow-y-auto">
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-[var(--font-heading)] font-semibold text-[18px] text-[#16211c]">管理帳本</h3>
          <button onClick={onClose} className="text-[#6b7a72] hover:text-[#16211c]" aria-label="關閉">
            <X size={18} />
          </button>
        </div>
        <p className="text-[13px] text-[#6b7a72] mb-4">
          每個帳本有自己的帳戶與交易，切換後所有頁面資料會一起切換。
        </p>

        <div className="flex gap-2 mb-4">
          <input
            className="ctl"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="新帳本名稱，例如：店面帳"
          />
          <RedBtn
            className="shrink-0"
            onClick={() => { if (newName.trim()) { addBook(newName); setNewName(""); } }}
          >
            新增帳本
          </RedBtn>
        </div>

        <div className="space-y-2">
          {books.map((b) => (
            <div key={b.id} className="border border-[#e1e7e0] rounded-lg p-3 bg-[#fafbfa]">
              {editingId === b.id ? (
                <div className="flex gap-2">
                  <input className="ctl" value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus />
                  <GhostBtn
                    onClick={() => { renameBook(b.id, editName); setEditingId(null); }}
                    className="shrink-0"
                  >
                    儲存
                  </GhostBtn>
                  <GhostBtn onClick={() => setEditingId(null)} className="shrink-0">取消</GhostBtn>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#16211c] truncate">{b.name}</div>
                    <div className="text-[11px] text-[#6b7a72] tnum">
                      {b.accounts.length} 個帳戶 ・ {b.transactions.length} 筆交易
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => { setEditingId(b.id); setEditName(b.name); }}
                      className="p-2 rounded-md text-[#6b7a72] hover:text-[#1f6f4f] hover:bg-[#eef2ee]"
                      aria-label="改名"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => setConfirmId(b.id)}
                      disabled={books.length <= 1}
                      className="p-2 rounded-md text-[#6b7a72] hover:text-[#c0392b] hover:bg-[#fbeae8] disabled:opacity-30 disabled:hover:bg-transparent"
                      aria-label="刪除"
                    >
                      <Trash size={15} />
                    </button>
                  </div>
                </div>
              )}
              {confirmId === b.id && (
                <div className="mt-3 border-t border-[#e1e7e0] pt-3">
                  <div className="flex items-start gap-2 text-[13px] text-[#c0392b] mb-2">
                    <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
                    刪除「{b.name}」會一併移除其中的 {b.accounts.length} 個帳戶與 {b.transactions.length} 筆交易，無法復原。
                  </div>
                  <div className="flex gap-2">
                    <GhostBtn danger onClick={() => { deleteBook(b.id); setConfirmId(null); }}>確認刪除</GhostBtn>
                    <GhostBtn onClick={() => setConfirmId(null)}>取消</GhostBtn>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end">
          <GhostBtn onClick={onClose}>完成</GhostBtn>
        </div>
      </div>
    </div>
  );
}
