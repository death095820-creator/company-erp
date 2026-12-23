"use client";
import { useState } from "react";
import { useAppStore } from "@/lib/store";
import { useActiveBook } from "@/lib/hooks";
import { fmt, fmtNT } from "@/lib/format";
import { PageHeader, Panel, SectionTitle, Btn, Badge, Field, Modal, EmptyRow } from "./ui";
import type { AccountType } from "@/lib/types";
import { Bank, Money, PencilSimple, Trash, Plus, WarningCircle } from "@phosphor-icons/react";

export function AccountsPage() {
  const { book, stats } = useActiveBook();
  const addAccount = useAppStore((s) => s.addAccount);
  const updateAccount = useAppStore((s) => s.updateAccount);
  const deleteAccount = useAppStore((s) => s.deleteAccount);

  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("bank");
  const [opening, setOpening] = useState("");
  const [err, setErr] = useState("");

  const [editing, setEditing] = useState<{ id: string; name: string; type: AccountType; opening: string } | null>(null);
  const [removing, setRemoving] = useState<{ id: string; name: string; count: number } | null>(null);

  function submit() {
    if (!name.trim()) return setErr("請輸入帳戶名稱");
    const amt = Number(opening || 0);
    if (Number.isNaN(amt)) return setErr("期初餘額需為數字");
    addAccount(name, type, amt);
    setName("");
    setOpening("");
    setType("bank");
    setErr("");
  }

  return (
    <div>
      <PageHeader
        title="帳戶管理"
        subtitle={`${book.name}・自行維護銀行與現金帳戶及各帳戶期初餘額`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Panel className="overflow-hidden lg:col-span-1">
          <SectionTitle index="1" title="新增帳戶" />
          <div className="p-5 space-y-3.5">
            <Field label="帳戶名稱">
              <input className="ctl" value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：玉山銀行、錢包現金" />
            </Field>
            <Field label="類型">
              <select className="ctl" value={type} onChange={(e) => setType(e.target.value as AccountType)}>
                <option value="bank">銀行</option>
                <option value="cash">現金</option>
              </select>
            </Field>
            <Field label="期初餘額（元）">
              <input className="ctl tnum" inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="0" />
            </Field>
            {err && (
              <div className="flex items-center gap-1.5 text-[13px] text-[#c0392b]">
                <WarningCircle size={15} /> {err}
              </div>
            )}
            <Btn onClick={submit} className="w-full">
              <Plus size={15} /> 新增帳戶
            </Btn>
            <p className="text-xs text-[#9aa8a0] leading-relaxed pt-1">
              期初餘額代表開始記帳前此帳戶已有的金額，之後的餘額、月報表與年匯總表都會據此計算。
            </p>
          </div>
        </Panel>

        <Panel className="overflow-hidden lg:col-span-2">
          <SectionTitle index="2" title={`目前帳戶（${stats.length} 個）`} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                  <th className="text-left font-medium px-5 py-2.5">帳戶</th>
                  <th className="text-left font-medium px-3 py-2.5">類型</th>
                  <th className="text-right font-medium px-3 py-2.5">期初餘額</th>
                  <th className="text-right font-medium px-3 py-2.5">交易筆數</th>
                  <th className="text-right font-medium px-3 py-2.5">目前餘額</th>
                  <th className="text-right font-medium px-5 py-2.5">操作</th>
                </tr>
              </thead>
              <tbody>
                {stats.length === 1 && (
                  <EmptyRow colSpan={6} text="這是唯一帳戶，無法再刪除；可先新增其他帳戶。" />
                )}
                {stats.map((s) => (
                  <tr key={s.account.id} className="border-t border-[#eef2ee] hover:bg-[#fafcfa]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-7 h-7 rounded grid place-items-center ${s.account.type === "bank" ? "bg-[#e8f1ec] text-[#1f6f4f]" : "bg-[#fbf3d9] text-[#8a6d1f]"}`}>
                          {s.account.type === "bank" ? <Bank size={15} /> : <Money size={15} />}
                        </span>
                        <span className="text-[#16211c] font-medium">{s.account.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3"><Badge tone={s.account.type}>{s.account.type === "bank" ? "銀行" : "現金"}</Badge></td>
                    <td className="px-3 py-3 text-right tnum font-mono text-[#4b5a52]">{fmt(s.account.opening)}</td>
                    <td className="px-3 py-3 text-right tnum font-mono text-[#6b7a72]">{s.count}</td>
                    <td className={`px-3 py-3 text-right tnum font-mono font-semibold ${s.balance < 0 ? "text-[#c0392b]" : "text-[#16211c]"}`}>{fmt(s.balance)}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => setEditing({ id: s.account.id, name: s.account.name, type: s.account.type, opening: String(s.account.opening) })}
                        className="inline-flex items-center gap-1 text-[13px] text-[#1f6f4f] hover:underline mr-3"
                      >
                        <PencilSimple size={14} /> 編輯
                      </button>
                      <button
                        onClick={() => setRemoving({ id: s.account.id, name: s.account.name, count: s.count })}
                        className="inline-flex items-center gap-1 text-[13px] text-[#c0392b] hover:underline disabled:opacity-40"
                        disabled={stats.length <= 1}
                      >
                        <Trash size={14} /> 刪除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              {stats.length > 1 && (
                <tfoot>
                  <tr className="bg-[#f7f9f7] border-t border-[#e1e7e0] font-semibold text-sm">
                    <td className="px-5 py-3 text-[#16211c]" colSpan={2}>合計</td>
                    <td className="px-3 py-3 text-right tnum font-mono">{fmt(stats.reduce((a, s) => a + s.account.opening, 0))}</td>
                    <td className="px-3 py-3 text-right tnum font-mono">{stats.reduce((a, s) => a + s.count, 0)}</td>
                    <td className="px-3 py-3 text-right tnum font-mono">{fmt(stats.reduce((a, s) => a + s.balance, 0))}</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <div className="px-5 py-3.5 border-t border-[#e1e7e0] bg-[#fafcfa] text-xs text-[#6b7a72] flex items-center justify-between flex-wrap gap-2">
            <span>目前總餘額</span>
            <span className="tnum font-mono font-semibold text-[#16211c]">{fmtNT(stats.reduce((a, s) => a + s.balance, 0))}</span>
          </div>
        </Panel>
      </div>

      {editing && (
        <Modal title="編輯帳戶" onClose={() => setEditing(null)}>
          <div className="space-y-3.5">
            <Field label="帳戶名稱">
              <input className="ctl" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </Field>
            <Field label="類型">
              <select className="ctl" value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as AccountType })}>
                <option value="bank">銀行</option>
                <option value="cash">現金</option>
              </select>
            </Field>
            <Field label="期初餘額（元）">
              <input className="ctl tnum" inputMode="decimal" value={editing.opening} onChange={(e) => setEditing({ ...editing, opening: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 pt-1">
              <Btn variant="outline" onClick={() => setEditing(null)}>取消</Btn>
              <Btn
                onClick={() => {
                  const amt = Number(editing.opening || 0);
                  updateAccount(editing.id, {
                    name: editing.name.trim() || "未命名帳戶",
                    type: editing.type,
                    opening: Number.isNaN(amt) ? 0 : amt,
                  });
                  setEditing(null);
                }}
              >
                儲存變更
              </Btn>
            </div>
          </div>
        </Modal>
      )}

      {removing && (
        <Modal title="刪除帳戶" onClose={() => setRemoving(null)}>
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 text-sm text-[#4b5a52] leading-relaxed">
              <WarningCircle size={20} className="text-[#c0392b] shrink-0 mt-0.5" />
              <div>
                確定刪除「<span className="font-medium text-[#16211c]">{removing.name}</span>」？
                {removing.count > 0 && (
                  <>此帳戶的 <span className="font-medium text-[#c0392b] tnum">{removing.count}</span> 筆交易也會一併刪除，且無法復原。</>
                )}
                {removing.count === 0 && <>此帳戶沒有交易紀錄。</>}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Btn variant="outline" onClick={() => setRemoving(null)}>取消</Btn>
              <Btn
                variant="danger"
                onClick={() => {
                  deleteAccount(removing.id);
                  setRemoving(null);
                }}
              >
                <Trash size={14} /> 確認刪除
              </Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
