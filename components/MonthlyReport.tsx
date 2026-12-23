"use client";
import { useMemo, useState } from "react";
import { useActiveBook } from "@/lib/hooks";
import { fmt, fmtNT, monthKey, monthLabel } from "@/lib/format";
import { downloadCSV } from "@/lib/backup";
import { groupByCat, sumsOf } from "@/lib/calc";
import { PageHeader, Panel, SectionTitle, EmptyRow, Btn } from "./ui";
import type { Transaction } from "@/lib/types";
import { DownloadSimple, ArrowLeft, ArrowRight } from "@phosphor-icons/react";

/** 該月份以前的累計淨額（不含當月） → 期初 */
function balanceBefore(book: ReturnType<typeof useActiveBook>["book"], accountId: string, ym: string): number {
  const acc = book.accounts.find((a) => a.id === accountId);
  if (!acc) return 0;
  return book.transactions
    .filter((t) => t.accountId === accountId && monthKey(t.date) < ym)
    .reduce((a, t) => a + (t.type === "income" ? t.amount : -t.amount), acc.opening);
}

export function MonthlyReport() {
  const { book } = useActiveBook();
  const now = new Date();
  const [ym, setYm] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);

  const tx = useMemo(
    () => book.transactions.filter((t) => monthKey(t.date) === ym),
    [book.transactions, ym]
  );
  const sums = useMemo(() => sumsOf(tx), [tx]);
  const expenseByCat = useMemo(() => groupByCat(tx.filter((t) => t.type === "expense")), [tx]);
  const incomeByCat = useMemo(() => groupByCat(tx.filter((t) => t.type === "income")), [tx]);

  const accountRows = useMemo(
    () =>
      book.accounts.map((acc) => {
        const list = tx.filter((t) => t.accountId === acc.id);
        const s = sumsOf(list);
        const begin = balanceBefore(book, acc.id, ym);
        return { acc, ...s, begin, end: begin + s.net, count: list.length };
      }),
    [book, tx, ym]
  );

  function shiftMonth(delta: number) {
    const [y, m] = ym.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setYm(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  function exportCSV() {
    const rows: string[][] = [["日期", "類型", "分類", "項目", "帳戶", "記帳人", "金額", "備註"]];
    const sorted = [...tx].sort((a, b) => a.date.localeCompare(b.date));
    sorted.forEach((t: Transaction) => {
      const accName = book.accounts.find((a) => a.id === t.accountId)?.name ?? "";
      rows.push([
        t.date,
        t.type === "income" ? "收入" : "支出",
        t.category,
        t.description,
        accName,
        t.createdBy || "未標記",
        String(t.amount),
        t.note ?? "",
      ]);
    });
    rows.push([]);
    rows.push(["", "", "", "", "", "", "", ""]);
    rows.push(["帳戶", "期初餘額", "本月收入", "本月支出", "期末餘額", "", "", ""]);
    accountRows.forEach((r) =>
      rows.push([r.acc.name, String(r.begin), String(r.income), String(r.expense), String(r.end), "", "", ""])
    );
    downloadCSV(`月報表-${book.name}-${ym}.csv`, rows);
  }

  const maxCat = Math.max(...expenseByCat.map(([, v]) => v), 1);

  return (
    <div>
      <PageHeader
        title="月報表"
        subtitle={`${book.name}・${monthLabel(ym)}`}
        right={
          <Btn variant="outline" size="sm" onClick={exportCSV}>
            <DownloadSimple size={15} /> 匯出 CSV
          </Btn>
        }
      />

      <div className="flex items-center gap-3 mb-5">
        <Btn variant="outline" size="sm" onClick={() => shiftMonth(-1)}><ArrowLeft size={14} /> 上月</Btn>
        <input
          type="month"
          value={ym}
          onChange={(e) => setYm(e.target.value)}
          className="ctl !w-auto tnum"
        />
        <Btn variant="outline" size="sm" onClick={() => shiftMonth(1)}>下月 <ArrowRight size={14} /></Btn>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatBox label="本月收入" value={sums.income} tone="income" />
        <StatBox label="本月支出" value={sums.expense} tone="expense" />
        <StatBox label="本月淨額" value={sums.net} tone={sums.net >= 0 ? "income" : "expense"} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Panel className="overflow-hidden">
          <SectionTitle index="1" title="各帳戶期初／期末餘額" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                  <th className="text-left font-medium px-5 py-2.5">帳戶</th>
                  <th className="text-right font-medium px-3 py-2.5">期初</th>
                  <th className="text-right font-medium px-3 py-2.5">收入</th>
                  <th className="text-right font-medium px-3 py-2.5">支出</th>
                  <th className="text-right font-medium px-5 py-2.5">期末</th>
                </tr>
              </thead>
              <tbody>
                {accountRows.length === 0 && <EmptyRow colSpan={5} text="此帳套尚無帳戶" />}
                {accountRows.map((r) => (
                  <tr key={r.acc.id} className="border-t border-[#eef2ee]">
                    <td className="px-5 py-3 text-[#16211c]">
                      {r.acc.name}
                      <span className="ml-1.5 text-[11px] text-[#9aa8a0]">{r.acc.type === "bank" ? "銀行" : "現金"}</span>
                    </td>
                    <td className="px-3 py-3 text-right tnum font-mono text-[#4b5a52]">{fmt(r.begin)}</td>
                    <td className="px-3 py-3 text-right tnum font-mono text-[#1f8a52]">{fmt(r.income)}</td>
                    <td className="px-3 py-3 text-right tnum font-mono text-[#c0392b]">{fmt(r.expense)}</td>
                    <td className={`px-5 py-3 text-right tnum font-mono font-semibold ${r.end < 0 ? "text-[#c0392b]" : "text-[#16211c]"}`}>{fmt(r.end)}</td>
                  </tr>
                ))}
              </tbody>
              {accountRows.length > 0 && (
                <tfoot>
                  <tr className="bg-[#f7f9f7] border-t border-[#e1e7e0] text-sm font-semibold">
                    <td className="px-5 py-3 text-[#16211c]">合計</td>
                    <td className="px-3 py-3 text-right tnum font-mono">{fmt(accountRows.reduce((a, r) => a + r.begin, 0))}</td>
                    <td className="px-3 py-3 text-right tnum font-mono text-[#1f8a52]">{fmt(sums.income)}</td>
                    <td className="px-3 py-3 text-right tnum font-mono text-[#c0392b]">{fmt(sums.expense)}</td>
                    <td className="px-5 py-3 text-right tnum font-mono">{fmt(accountRows.reduce((a, r) => a + r.end, 0))}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </Panel>

        <Panel className="overflow-hidden flex flex-col">
          <SectionTitle index="2" title="支出分類排行" />
          <div className="p-5 space-y-3">
            {expenseByCat.length === 0 && (
              <p className="text-sm text-[#6b7a72] py-6 text-center">本月尚無支出紀錄</p>
            )}
            {expenseByCat.map(([cat, v]) => (
              <div key={cat}>
                <div className="flex items-center justify-between text-[13px] mb-1">
                  <span className="text-[#16211c]">{cat}</span>
                  <span className="tnum font-mono text-[#4b5a52]">{fmt(v)}</span>
                </div>
                <div className="h-2 bg-[#eef2ee] rounded-full overflow-hidden">
                  <div className="h-full bg-[#d9b84a] rounded-full" style={{ width: `${Math.round((v / maxCat) * 100)}%` }} />
                </div>
              </div>
            ))}
            {incomeByCat.length > 0 && (
              <div className="pt-3 mt-3 border-t border-[#eef2ee] space-y-1.5">
                <div className="text-[11px] text-[#9aa8a0] uppercase tracking-wide">收入來源</div>
                {incomeByCat.map(([cat, v]) => (
                  <div key={cat} className="flex items-center justify-between text-[13px]">
                    <span className="text-[#4b5a52]">{cat}</span>
                    <span className="tnum font-mono text-[#1f8a52]">{fmt(v)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Panel>
      </div>

      <Panel className="overflow-hidden">
        <SectionTitle index="3" title={`本月交易明細（${tx.length} 筆）`} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                <th className="text-left font-medium px-5 py-2.5">日期</th>
                <th className="text-left font-medium px-3 py-2.5">分類</th>
                <th className="text-left font-medium px-3 py-2.5">項目</th>
                <th className="text-left font-medium px-3 py-2.5">帳戶</th>
                <th className="text-left font-medium px-3 py-2.5 whitespace-nowrap">記帳人</th>
                <th className="text-right font-medium px-5 py-2.5">金額</th>
              </tr>
            </thead>
            <tbody>
              {tx.length === 0 && <EmptyRow colSpan={6} text="本月尚無交易紀錄" />}
              {[...tx].sort((a, b) => a.date.localeCompare(b.date)).map((t) => (
                <tr key={t.id} className="border-t border-[#eef2ee] hover:bg-[#fafcfa]">
                  <td className="px-5 py-2.5 text-[#6b7a72] tnum whitespace-nowrap">{t.date.slice(5).replace("-", "/")}</td>
                  <td className="px-3 py-2.5 text-[#16211c] whitespace-nowrap">{t.category}</td>
                  <td className="px-3 py-2.5 text-[#16211c]">{t.description}</td>
                  <td className="px-3 py-2.5 text-[#6b7a72] whitespace-nowrap">{book.accounts.find((a) => a.id === t.accountId)?.name ?? "—"}</td>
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
                  <td className={`px-5 py-2.5 text-right tnum font-mono whitespace-nowrap ${t.type === "income" ? "text-[#1f8a52]" : "text-[#c0392b]"}`}>
                    {t.type === "income" ? "+" : "−"}{fmt(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function StatBox({ label, value, tone }: { label: string; value: number; tone: "income" | "expense" }) {
  const color = tone === "income" ? "text-[#1f8a52]" : "text-[#c0392b]";
  return (
    <Panel className="p-5">
      <div className="text-[13px] text-[#6b7a72] mb-2">{label}</div>
      <div className={`font-[var(--font-heading)] font-bold text-[26px] tnum leading-none ${color}`}>{fmtNT(value)}</div>
    </Panel>
  );
}
