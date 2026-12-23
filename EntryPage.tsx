"use client";
import { useEffect, useMemo, useState } from "react";
import { useAppStore } from "@/lib/store";
import { useActiveBook, accountNameOf } from "@/lib/hooks";
import { fmt, fmtNT, monthKey, todayStr, twDate } from "@/lib/format";
import { exportBookCSV } from "@/lib/backup";
import { PageHeader, Panel, Field as _F, EmptyRow, Modal, Btn } from "./ui";
import type { TxType, Transaction } from "@/lib/types";
import { PencilSimple, Trash, Plus, MagnifyingGlass, X, FileCsv, CheckCircle } from "@phosphor-icons/react";

const inputCls = "ctl";

export function EntryPage() {
  const { book } = useActiveBook();
  const { transactions, categories, accounts } = book;
  const addTransaction = useAppStore((s) => s.addTransaction);
  const updateTransaction = useAppStore((s) => s.updateTransaction);
  const deleteTransaction = useAppStore((s) => s.deleteTransaction);
  const addCategory = useAppStore((s) => s.addCategory);

  const now = new Date();
  const curYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const [fDate, setFDate] = useState(todayStr());
  const [fType, setFType] = useState<TxType>("expense");
  const [fCat, setFCat] = useState("");
  const [fDesc, setFDesc] = useState("");
  const [fAmt, setFAmt] = useState("");
  const [fAccId, setFAccId] = useState(accounts[0]?.id ?? "");
  const [fNote, setFNote] = useState("");
  const [newCat, setNewCat] = useState("");
  const [showNewCat, setShowNewCat] = useState(false);
  const [hint, setHint] = useState("");

  const [fMonth, setFMonth] = useState(curYM);
  const [fTypeFilter, setFTypeFilter] = useState<"" | TxType>("");
  const [fAccFilter, setFAccFilter] = useState("");
  const [fBookkeeper, setFBookkeeper] = useState("");
  const [fKeyword, setFKeyword] = useState("");
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [exportNotice, setExportNotice] = useState("");

  useEffect(() => {
    if (!exportNotice) return;
    const id = window.setTimeout(() => setExportNotice(""), 4500);
    return () => window.clearTimeout(id);
  }, [exportNotice]);

  function handleExportFullCSV() {
    const res = exportBookCSV(book);
    setExportNotice(`已匯出「${res.filename}」（共 ${fmt(res.count)} 筆交易，Excel 開啟中文不亂碼）`);
  }

  // 帳戶被刪除或帳套切換時，確保選到的帳戶仍存在
  useEffect(() => {
    if (!accounts.some((a) => a.id === fAccId)) setFAccId(accounts[0]?.id ?? "");
  }, [accounts, fAccId]);

  const catList = fType === "income" ? categories.income : categories.expense;
  const effCat = fCat && catList.includes(fCat) ? fCat : catList[0] ?? "";

  const bookkeepers = useMemo(() => {
    const s = new Set<string>();
    for (const t of transactions) s.add(t.createdBy || "未標記");
    return [...s].sort((a, b) => a.localeCompare(b, "zh-Hant"));
  }, [transactions]);

  const monthTx = useMemo(() => {
    return transactions
      .filter((t) => monthKey(t.date) === fMonth)
      .filter((t) => (fTypeFilter ? t.type === fTypeFilter : true))
      .filter((t) => (fAccFilter ? t.accountId === fAccFilter : true))
      .filter((t) => (fBookkeeper ? (t.createdBy || "未標記") === fBookkeeper : true))
      .filter((t) =>
        fKeyword
          ? (t.description + t.category + (t.note || "") + (t.createdBy || "")).toLowerCase().includes(fKeyword.toLowerCase())
          : true
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, fMonth, fTypeFilter, fAccFilter, fBookkeeper, fKeyword]);

  const sums = useMemo(() => {
    const inc = monthTx.filter((t) => t.type === "income").reduce((a, t) => a + t.amount, 0);
    const exp = monthTx.filter((t) => t.type === "expense").reduce((a, t) => a + t.amount, 0);
    return { inc, exp, net: inc - exp };
  }, [monthTx]);

  function submit() {
    const amt = parseInt(fAmt, 10);
    if (!amt || amt <= 0) return setHint("請輸入大於 0 的金額");
    if (!fDesc.trim()) return setHint("請輸入項目說明");
    if (!fAccId) return setHint("請先到「帳戶管理」建立帳戶");
    addTransaction({
      date: fDate, type: fType, category: effCat, description: fDesc.trim(),
      amount: amt, accountId: fAccId, note: fNote.trim() || undefined,
    });
    setFDesc(""); setFAmt(""); setFNote(""); setHint("");
  }

  function addNewCat() {
    const name = newCat.trim();
    if (!name) return;
    addCategory(fType, name);
    setFCat(name);
    setNewCat("");
    setShowNewCat(false);
  }

  return (
    <div>
      <PageHeader title="記帳" subtitle={`${book.name}・新增交易與明細管理`} />

      <Panel className="p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-[var(--font-heading)] font-bold text-[15px] text-[#16211c]">新增交易</h3>
          <span className="text-xs text-[#6b7a72]">金額輸入僅接受正數，類型決定加減</span>
        </div>

        <div className="inline-flex rounded-md border border-[#d5ded7] overflow-hidden mb-4">
          <button onClick={() => setFType("income")} className={`px-5 py-2 text-sm font-medium transition-colors ${fType === "income" ? "bg-[#1f6f4f] text-white" : "bg-white text-[#6b7a72] hover:text-[#16211c]"}`}>收入</button>
          <button onClick={() => setFType("expense")} className={`px-5 py-2 text-sm font-medium transition-colors ${fType === "expense" ? "bg-[#c0392b] text-white" : "bg-white text-[#6b7a72] hover:text-[#16211c]"}`}>支出</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">日期</span>
            <input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} className={inputCls} />
          </label>
          <div>
            <span className="block text-xs text-[#6b7a72] mb-1.5">分類</span>
            <div className="flex gap-2">
              <select value={effCat} onChange={(e) => setFCat(e.target.value)} className={inputCls + " flex-1"}>
                {catList.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <button onClick={() => setShowNewCat((v) => !v)} className="shrink-0 px-2.5 rounded-md border border-[#d5ded7] text-[#1f6f4f] hover:border-[#1f6f4f]" aria-label="新增分類">
                <Plus size={16} weight="bold" />
              </button>
            </div>
            {showNewCat && (
              <div className="flex gap-2 mt-2">
                <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="新分類名稱" className={inputCls + " flex-1"} onKeyDown={(e) => e.key === "Enter" && addNewCat()} />
                <Btn size="sm" onClick={addNewCat} className="shrink-0">新增</Btn>
              </div>
            )}
          </div>
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">項目說明</span>
            <input value={fDesc} onChange={(e) => setFDesc(e.target.value)} placeholder="例如：一月房租" className={inputCls} />
          </label>
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">金額（NT$）</span>
            <input type="number" min="1" value={fAmt} onChange={(e) => setFAmt(e.target.value)} placeholder="0" className={inputCls + " tnum"} />
          </label>
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">帳戶</span>
            <select value={fAccId} onChange={(e) => setFAccId(e.target.value)} className={inputCls}>
              {accounts.length === 0 && <option value="">（尚未建立帳戶）</option>}
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}（{a.type === "bank" ? "銀行" : "現金"}）</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">備註</span>
            <input value={fNote} onChange={(e) => setFNote(e.target.value)} placeholder="選填" className={inputCls} />
          </label>
        </div>

        <div className="mt-4 flex items-center justify-end gap-3">
          {hint && <span className="text-[13px] text-[#c0392b]">{hint}</span>}
          <Btn onClick={submit} className="!px-5 !py-2">新增交易</Btn>
        </div>
      </Panel>

      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">月份</span>
            <input type="month" value={fMonth} onChange={(e) => setFMonth(e.target.value)} className={inputCls} />
          </label>
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">類型</span>
            <select value={fTypeFilter} onChange={(e) => setFTypeFilter(e.target.value as "" | TxType)} className={inputCls}>
              <option value="">全部</option>
              <option value="income">收入</option>
              <option value="expense">支出</option>
            </select>
          </label>
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">帳戶</span>
            <select value={fAccFilter} onChange={(e) => setFAccFilter(e.target.value)} className={inputCls}>
              <option value="">全部帳戶</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">記帳人</span>
            <select value={fBookkeeper} onChange={(e) => setFBookkeeper(e.target.value)} className={inputCls}>
              <option value="">全部記帳人</option>
              {bookkeepers.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs text-[#6b7a72] mb-1.5">關鍵字</span>
            <div className="relative">
              <MagnifyingGlass size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9aa8a0]" />
              <input value={fKeyword} onChange={(e) => setFKeyword(e.target.value)} placeholder="搜尋項目／分類" className={inputCls + " pl-7"} />
            </div>
          </label>
        </div>
        <Btn variant="outline" size="sm" onClick={handleExportFullCSV} className="shrink-0">
          <FileCsv size={15} /> 匯出完整 CSV
        </Btn>
      </div>

      {exportNotice && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#1f6f4f]/25 bg-[#1f6f4f]/8 px-3.5 py-2 text-xs text-[#1f6f4f]">
          <CheckCircle size={16} className="shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      <Panel className="overflow-hidden">
        <div className="px-5 py-3 border-b border-[#e1e7e0] flex items-center justify-between">
          <h3 className="font-[var(--font-heading)] font-bold text-[15px] text-[#16211c]">
            {fMonth.split("-")[0]} 年 {parseInt(fMonth.split("-")[1], 10)} 月明細
          </h3>
          <span className="text-xs text-[#6b7a72] tnum">{monthTx.length} 筆</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                <th className="text-left font-medium px-5 py-2.5">日期</th>
                <th className="text-left font-medium px-3 py-2.5">類型</th>
                <th className="text-left font-medium px-3 py-2.5">分類</th>
                <th className="text-left font-medium px-3 py-2.5">項目</th>
                <th className="text-left font-medium px-3 py-2.5">帳戶</th>
                <th className="text-left font-medium px-3 py-2.5 whitespace-nowrap">記帳人</th>
                <th className="text-right font-medium px-3 py-2.5">金額</th>
                <th className="text-center font-medium px-3 py-2.5">操作</th>
              </tr>
            </thead>
            <tbody>
              {monthTx.length === 0 && <EmptyRow colSpan={8} text="本月尚無交易紀錄" />}
              {monthTx.map((t) => (
                <tr key={t.id} className="border-t border-[#eef2ee] hover:bg-[#fafcfa]">
                  <td className="px-5 py-2.5 text-[#6b7a72] tnum whitespace-nowrap">{twDate(t.date)}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${t.type === "income" ? "bg-[#1f8a52]/10 text-[#1f8a52]" : "bg-[#c0392b]/10 text-[#c0392b]"}`}>
                      {t.type === "income" ? "收入" : "支出"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[#16211c] whitespace-nowrap">{t.category}</td>
                  <td className="px-3 py-2.5 text-[#16211c]">
                    {t.description}
                    {t.note && <span className="text-[11px] text-[#9aa8a0] ml-1.5">（{t.note}）</span>}
                  </td>
                  <td className="px-3 py-2.5 text-[#6b7a72] whitespace-nowrap">{accountNameOf(book, t.accountId)}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded bg-[#eef2ee] text-[#32433a] text-xs font-medium"
                      title={
                        t.updatedBy && t.updatedBy !== t.createdBy
                          ? `原記帳人：${t.createdBy || "未標記"}／最後編輯：${t.updatedBy}`
                          : `記帳人：${t.createdBy || "未標記"}`
                      }
                    >
                      {t.createdBy || "未標記"}
                    </span>
                  </td>
                  <td className={`px-3 py-2.5 text-right tnum font-mono whitespace-nowrap ${t.type === "income" ? "text-[#1f8a52]" : "text-[#c0392b]"}`}>
                    {t.type === "income" ? "+" : "−"}{fmt(t.amount)}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => setEditing(t)} className="text-[#6b7a72] hover:text-[#1f6f4f]" aria-label="編輯"><PencilSimple size={15} /></button>
                      <button onClick={() => deleteTransaction(t.id)} className="text-[#6b7a72] hover:text-[#c0392b]" aria-label="刪除"><Trash size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            {monthTx.length > 0 && (
              <tfoot>
                <tr className="bg-[#f7f9f7] border-t border-[#e1e7e0]">
                  <td colSpan={6} className="px-5 py-3">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                      <span className="text-[#6b7a72]">收入合計 <span className="tnum font-mono text-[#1f8a52] ml-1">{fmtNT(sums.inc)}</span></span>
                      <span className="text-[#6b7a72]">支出合計 <span className="tnum font-mono text-[#c0392b] ml-1">{fmtNT(sums.exp)}</span></span>
                      <span className="text-[#16211c] font-semibold">淨額 <span className={`tnum font-mono ml-1 ${sums.net >= 0 ? "text-[#1f8a52]" : "text-[#c0392b]"}`}>{fmtNT(sums.net)}</span></span>
                    </div>
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Panel>

      {editing && (
        <EditModal
          tx={editing}
          onClose={() => setEditing(null)}
          onSave={(updated) => { updateTransaction(editing.id, updated); setEditing(null); }}
        />
      )}
    </div>
  );
}

function EditModal({
  tx, onClose, onSave,
}: {
  tx: Transaction;
  onClose: () => void;
  onSave: (t: Omit<Transaction, "id">) => void;
}) {
  const { book } = useActiveBook();
  const { categories, accounts } = book;
  const [date, setDate] = useState(tx.date);
  const [type, setType] = useState<TxType>(tx.type);
  const [cat, setCat] = useState(tx.category);
  const [desc, setDesc] = useState(tx.description);
  const [amt, setAmt] = useState(String(tx.amount));
  const [accId, setAccId] = useState(tx.accountId);
  const [note, setNote] = useState(tx.note || "");

  const catList = type === "income" ? categories.income : categories.expense;
  const effCat = catList.includes(cat) ? cat : catList[0] ?? cat;

  return (
    <Modal title="編輯交易" onClose={onClose}>
      <div className="inline-flex rounded-md border border-[#d5ded7] overflow-hidden mb-4">
        <button onClick={() => setType("income")} className={`px-4 py-1.5 text-sm ${type === "income" ? "bg-[#1f6f4f] text-white" : "bg-white text-[#6b7a72]"}`}>收入</button>
        <button onClick={() => setType("expense")} className={`px-4 py-1.5 text-sm ${type === "expense" ? "bg-[#c0392b] text-white" : "bg-white text-[#6b7a72]"}`}>支出</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2 block">
          <span className="block text-xs text-[#6b7a72] mb-1">日期</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
        </label>
        <label className="block">
          <span className="block text-xs text-[#6b7a72] mb-1">分類</span>
          <select value={effCat} onChange={(e) => setCat(e.target.value)} className={inputCls}>
            {catList.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="block text-xs text-[#6b7a72] mb-1">帳戶</span>
          <select value={accId} onChange={(e) => setAccId(e.target.value)} className={inputCls}>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
        <label className="col-span-2 block">
          <span className="block text-xs text-[#6b7a72] mb-1">項目說明</span>
          <input value={desc} onChange={(e) => setDesc(e.target.value)} className={inputCls} />
        </label>
        <label className="block">
          <span className="block text-xs text-[#6b7a72] mb-1">金額</span>
          <input type="number" min="1" value={amt} onChange={(e) => setAmt(e.target.value)} className={inputCls + " tnum"} />
        </label>
        <label className="block">
          <span className="block text-xs text-[#6b7a72] mb-1">備註</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
        </label>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <Btn variant="outline" onClick={onClose}><X size={14} /> 取消</Btn>
        <Btn
          onClick={() => {
            const a = parseInt(amt, 10);
            if (!a || a <= 0 || !desc.trim()) return;
            onSave({ date, type, category: effCat, description: desc.trim(), amount: a, accountId: accId, note: note.trim() || undefined });
          }}
        >
          儲存變更
        </Btn>
      </div>
    </Modal>
  );
}
