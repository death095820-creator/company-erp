"use client";
import { useState } from "react";
import { useAppStore } from "@/lib/store";
import { useActiveBook } from "@/lib/hooks";
import { PageHeader, Panel, SectionTitle, Btn, Badge } from "./ui";
import { ArrowClockwise, SignOut, Trash, ArrowsLeftRight, UserCircle, Info } from "@phosphor-icons/react";

export function SettingsPage({ onNavigate }: { onNavigate?: (p: "sync") => void }) {
  const { user, book } = useActiveBook();
  const logout = useAppStore((s) => s.logout);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const clearDevice = useAppStore((s) => s.clearDevice);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [msg, setMsg] = useState("");

  return (
    <div>
      <PageHeader title="設定" subtitle="帳號、本機資料與顯示資訊" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <Panel className="overflow-hidden">
          <SectionTitle index="1" title="目前登入" />
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#1f6f4f] text-white grid place-items-center">
                <UserCircle size={24} weight="fill" />
              </div>
              <div>
                <div className="font-medium text-[#16211c]">{user?.name}</div>
                <div className="text-sm text-[#6b7a72]">@{user?.username}</div>
              </div>
              <div className="ml-auto"><Badge tone="neutral">本機帳號</Badge></div>
            </div>
            <div className="text-sm text-[#4b5a52] leading-relaxed bg-[#f7f9f7] rounded-lg p-4">
              目前帳套：<span className="font-medium text-[#16211c]">{book.name}</span>
              （{book.accounts.length} 個帳戶・{book.transactions.length} 筆交易）
              <div className="text-xs text-[#9aa8a0] mt-2">
                帳號密碼僅存在這台裝置的瀏覽器中，純粹為示範用途，並非真正的後端驗證。
              </div>
            </div>
            <Btn variant="outline" onClick={logout}>
              <SignOut size={15} /> 登出
            </Btn>
          </div>
        </Panel>

        <Panel className="overflow-hidden">
          <SectionTitle index="2" title="資料與同步" />
          <div className="p-5 space-y-4">
            <div className="text-sm text-[#4b5a52] leading-relaxed">
              匯出備份、匯入還原與同步碼都在「同步與備份」頁面。所有資料都存在此瀏覽器的 localStorage，換裝置需自行用同步碼搬移。
            </div>
            <Btn variant="outline" onClick={() => onNavigate?.("sync")}>
              <ArrowsLeftRight size={15} /> 前往同步與備份
            </Btn>
          </div>
        </Panel>

        <Panel className="overflow-hidden">
          <SectionTitle index="3" title="重設示範資料" />
          <div className="p-5 space-y-4">
            <p className="text-sm text-[#4b5a52] leading-relaxed">
              把你目前的帳套換回 2026 年示範資料（demo 為「個人帳」「店面帳」，admin 為「管理部帳」）。自行建立的帳套會被取代。
            </p>
            {confirmReset ? (
              <div className="flex gap-2">
                <Btn
                  variant="danger"
                  onClick={() => {
                    resetDemoData();
                    setConfirmReset(false);
                    setMsg("已重設為 2026 示範資料");
                  }}
                >
                  <ArrowClockwise size={15} /> 確認重設
                </Btn>
                <Btn variant="outline" onClick={() => setConfirmReset(false)}>取消</Btn>
              </div>
            ) : (
              <Btn variant="outline" onClick={() => setConfirmReset(true)}>
                <ArrowClockwise size={15} /> 重設示範資料
              </Btn>
            )}
          </div>
        </Panel>

        <Panel className="overflow-hidden border-[#e3b6b1]">
          <SectionTitle index="4" title="清除這台裝置的所有資料" />
          <div className="p-5 space-y-4">
            <p className="text-sm text-[#4b5a52] leading-relaxed">
              會刪除本機所有帳號、帳套與交易，回到初始的示範帳號狀態。此動作無法復原，建議先到「同步與備份」匯出備份。
            </p>
            {confirmClear ? (
              <div className="flex gap-2">
                <Btn variant="danger" onClick={() => clearDevice()}>
                  <Trash size={15} /> 確認清除全部
                </Btn>
                <Btn variant="outline" onClick={() => setConfirmClear(false)}>取消</Btn>
              </div>
            ) : (
              <Btn variant="outline" onClick={() => setConfirmClear(true)}>
                <Trash size={15} /> 清除本機資料
              </Btn>
            )}
          </div>
        </Panel>
      </div>

      {msg && (
        <div className="mt-4 flex items-center gap-2 text-sm text-[#1f6f4f]">
          <Info size={16} /> {msg}
        </div>
      )}
    </div>
  );
}
