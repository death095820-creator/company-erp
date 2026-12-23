"use client";
import { useMemo, useState } from "react";
import { useActiveBook } from "@/lib/hooks";
import { fmt, fmtNT, monthKey } from "@/lib/format";
import { downloadCSV } from "@/lib/backup";
import { PageHeader, Panel, SectionTitle, Btn, Badge, EmptyRow } from "./ui";
import { DownloadSimple, ArrowUpRight } from "@phosphor-icons/react";

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function YearlySummary({
  onSelectCategory,
}: {
  onSelectCategory?: (year: string, category: string) => void;
}) {
  const { book } = useActiveBook();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(String(currentYear));

  const months = useMemo(
    () =>
      MONTHS.map((m) => {
        const ym = `${year}-${String(m).padStart(2, "0")}`;
        const list = book.transactions.filter((t) => monthKey(t.date) === ym);
        const income = list.filter((t) => t.type === "income").reduce((a, t) => a + t.amount, 0);
        const expense = list.filter((t) => t.type === "expense").reduce((a, t) => a + t.amount, 0);
        return { ym, m, income, expense, net: income - expense, count: list.length };
      }),
    [book.transactions, year]
  );

  const totals = useMemo(() => {
    const income = months.reduce((a, r) => a + r.income, 0);
    const expense = months.reduce((a, r) => a + r.expense, 0);
    return { income, expense, net: income - expense, count: months.reduce((a, r) => a + r.count, 0) };
  }, [months]);

  /** 各帳戶每月月底餘額 */
  const accountMonthly = useMemo(() => {
    return book.accounts.map((acc) => {
      let running = acc.opening;
      const ends = MONTHS.map((m) => {
        const ym = `${year}-${String(m).padStart(2, "0")}`;
        book.transactions
          .filter((t) => t.accountId === acc.id && monthKey(t.date) === ym)
          .forEach((t) => {
            running += t.type === "income" ? t.amount : -t.amount;
          });
        return running;
      });
      return { acc, ends, opening: acc.opening };
    });
  }, [book, year]);

  /** 分類年度彙總（依金額由高到低，含支出與收入分類） */
  const categorySummary = useMemo(() => {
    const map = new Map<string, { category: string; expense: number; income: number; count: number }>();
    for (const t of book.transactions) {
      if (!t.date.startsWith(year)) continue;
      const cur = map.get(t.category) ?? { category: t.category, expense: 0, income: 0, count: 0 };
      if (t.type === "expense") cur.expense += t.amount;
      else cur.income += t.amount;
      cur.count += 1;
      map.set(t.category, cur);
    }
    return Array.from(map.values()).sort((a, b) => (b.expense + b.income) - (a.expense + a.income));
  }, [book.transactions, year]);

  function exportCSV() {
    const rows: string[][] = [[`${year} 年 ${book.name} 年度匯總`], []];
    rows.push(["月份", "筆數", "收入", "支出", "淨額"]);
    months.forEach((r) => rows.push([`${r.m} 月`, String(r.count), String(r.income), String(r.expense), String(r.net)]));
    rows.push(["合計", String(totals.count), String(totals.income), String(totals.expense), String(totals.net)]);
    rows.push([]);
    rows.push(["各帳戶月底餘額"]);
    rows.push(["帳戶", "期初", ...MONTHS.map((m) => `${m} 月底`)]);
    accountMonthly.forEach((r) => rows.push([r.acc.name, String(r.opening), ...r.ends.map(String)]));
    downloadCSV(`年匯總表-${book.name}-${year}.csv`, rows);
  }

  const maxVal = Math.max(...months.flatMap((r) => [r.income, r.expense]), 1);

  return (
    <div>
      <PageHeader
        title="年匯總表"
        subtitle={`${book.name}・${year} 年逐月收支與帳戶月底餘額`}
        right={
          <Btn variant="outline" size="sm" onClick={exportCSV}>
            <DownloadSimple size={15} /> 匯出 CSV
          </Btn>
        }
      />

      <div className="flex items-center gap-3 mb-5">
        <Btn variant="outline" size="sm" onClick={() => setYear(String(Number(year) - 1))}>{Number(year) - 1} 年</Btn>
        <span className="font-[var(--font-heading)] font-bold text-lg tnum">{year} 年</span>
        <Btn variant="outline" size="sm" onClick={() => setYear(String(Number(year) + 1))}>{Number(year) + 1} 年</Btn>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Panel className="p-5">
          <div className="text-[13px] text-[#6b7a72] mb-2">年度收入</div>
          <div className="font-[var(--font-heading)] font-bold text-[26px] tnum leading-none text-[#1f8a52]">{fmtNT(totals.income)}</div>
        </Panel>
        <Panel className="p-5">
          <div className="text-[13px] text-[#6b7a72] mb-2">年度支出</div>
          <div className="font-[var(--font-heading)] font-bold text-[26px] tnum leading-none text-[#c0392b]">{fmtNT(totals.expense)}</div>
        </Panel>
        <Panel className="p-5">
          <div className="text-[13px] text-[#6b7a72] mb-2">年度淨額</div>
          <div className={`font-[var(--font-heading)] font-bold text-[26px] tnum leading-none ${totals.net >= 0 ? "text-[#1f8a52]" : "text-[#c0392b]"}`}>
            {fmtNT(totals.net)}
          </div>
        </Panel>
      </div>

      <Panel className="overflow-hidden mb-6">
        <SectionTitle index="1" title="逐月收支" right={<span className="text-xs text-[#6b7a72] tnum">共 {totals.count} 筆</span>} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                <th className="text-left font-medium px-5 py-2.5 w-[76px]">月份</th>
                <th className="text-right font-medium px-3 py-2.5 w-[64px]">筆數</th>
                <th className="text-right font-medium px-3 py-2.5">收入</th>
                <th className="text-right font-medium px-3 py-2.5">支出</th>
                <th className="text-right font-medium px-3 py-2.5">淨額</th>
                <th className="text-left font-medium px-5 py-2.5 w-[34%]">收支對比</th>
              </tr>
            </thead>
            <tbody>
              {months.map((r) => (
                <tr key={r.ym} className="border-t border-[#eef2ee] hover:bg-[#fafcfa]">
                  <td className="px-5 py-2.5 text-[#16211c] font-medium">{r.m} 月</td>
                  <td className="px-3 py-2.5 text-right tnum font-mono text-[#6b7a72]">{r.count}</td>
                  <td className="px-3 py-2.5 text-right tnum font-mono text-[#1f8a52]">{r.income ? fmt(r.income) : "—"}</td>
                  <td className="px-3 py-2.5 text-right tnum font-mono text-[#c0392b]">{r.expense ? fmt(r.expense) : "—"}</td>
                  <td className={`px-3 py-2.5 text-right tnum font-mono font-semibold ${r.net > 0 ? "text-[#1f8a52]" : r.net < 0 ? "text-[#c0392b]" : "text-[#9aa8a0]"}`}>
                    {r.count ? fmt(r.net) : "—"}
                  </td>
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-1 h-4">
                      <div className="h-2 bg-[#1f6f4f] rounded-sm" style={{ width: `${(r.income / maxVal) * 46}%` }} />
                      <div className="h-2 bg-[#d9b84a] rounded-sm" style={{ width: `${(r.expense / maxVal) * 46}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#f7f9f7] border-t border-[#e1e7e0] font-semibold text-sm">
                <td className="px-5 py-3 text-[#16211c]">合計</td>
                <td className="px-3 py-3 text-right tnum font-mono">{totals.count}</td>
                <td className="px-3 py-3 text-right tnum font-mono text-[#1f8a52]">{fmt(totals.income)}</td>
                <td className="px-3 py-3 text-right tnum font-mono text-[#c0392b]">{fmt(totals.expense)}</td>
                <td className={`px-3 py-3 text-right tnum font-mono ${totals.net >= 0 ? "text-[#1f8a52]" : "text-[#c0392b]"}`}>{fmt(totals.net)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </Panel>

      <Panel className="overflow-hidden mb-6">
        <SectionTitle index="2" title="各帳戶月底餘額" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                <th className="text-left font-medium px-5 py-2.5 sticky left-0 bg-[#f7f9f7]">帳戶</th>
                <th className="text-right font-medium px-3 py-2.5">期初</th>
                {MONTHS.map((m) => <th key={m} className="text-right font-medium px-3 py-2.5 tnum">{m}月</th>)}
              </tr>
            </thead>
            <tbody>
              {accountMonthly.map((r) => (
                <tr key={r.acc.id} className="border-t border-[#eef2ee]">
                  <td className="px-5 py-2.5 text-[#16211c] sticky left-0 bg-white whitespace-nowrap">
                    {r.acc.name}
                    <span className="ml-1.5 text-[11px] text-[#9aa8a0]">{r.acc.type === "bank" ? "銀行" : "現金"}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right tnum font-mono text-[#6b7a72]">{fmt(r.opening)}</td>
                  {r.ends.map((v, i) => (
                    <td key={i} className={`px-3 py-2.5 text-right tnum font-mono ${v < 0 ? "text-[#c0392b]" : "text-[#16211c]"}`}>{fmt(v)}</td>
                  ))}
                </tr>
              ))}
              <tr className="bg-[#f7f9f7] border-t border-[#e1e7e0] font-semibold">
                <td className="px-5 py-3 text-[#16211c] sticky left-0 bg-[#f7f9f7]">合計</td>
                <td className="px-3 py-3 text-right tnum font-mono">{fmt(accountMonthly.reduce((a, r) => a + r.opening, 0))}</td>
                {MONTHS.map((_, i) => (
                  <td key={i} className="px-3 py-3 text-right tnum font-mono">{fmt(accountMonthly.reduce((a, r) => a + r.ends[i], 0))}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <SectionTitle
          index="3"
          title="分類年度彙總"
          right={<span className="text-xs text-[#6b7a72]">點擊分類名稱可查看該年度每月明細</span>}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                <th className="text-left font-medium px-5 py-2.5">分類</th>
                <th className="text-right font-medium px-3 py-2.5 w-[72px]">筆數</th>
                <th className="text-right font-medium px-3 py-2.5">年度支出</th>
                <th className="text-right font-medium px-3 py-2.5">年度收入</th>
                <th className="text-right font-medium px-5 py-2.5 w-[130px]">佔年度總支出</th>
              </tr>
            </thead>
            <tbody>
              {categorySummary.length === 0 && (
                <EmptyRow colSpan={5} text={`${year} 年尚無任何交易紀錄`} />
              )}
              {categorySummary.map((c) => {
                const ratio = totals.expense > 0 ? (c.expense / totals.expense) * 100 : 0;
                return (
                  <tr key={c.category} className="border-t border-[#eef2ee] hover:bg-[#fafcfa]">
                    <td className="px-5 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectCategory?.(year, c.category)}
                        className="inline-flex items-center gap-1.5 text-[#1f6f4f] hover:underline font-medium text-left"
                      >
                        <span>{c.category}</span>
                        <ArrowUpRight size={13} className="text-[#6b7a72]" />
                      </button>
                      {c.expense > 0 && c.income === 0 && (
                        <span className="ml-2"><Badge tone="expense">支出</Badge></span>
                      )}
                      {c.income > 0 && c.expense === 0 && (
                        <span className="ml-2"><Badge tone="income">收入</Badge></span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right tnum font-mono text-[#6b7a72]">{c.count}</td>
                    <td className="px-3 py-2.5 text-right tnum font-mono text-[#c0392b]">
                      {c.expense ? fmt(c.expense) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right tnum font-mono text-[#1f8a52]">
                      {c.income ? fmt(c.income) : "—"}
                    </td>
                    <td className="px-5 py-2.5 text-right tnum font-mono text-[#6b7a72]">
                      {c.expense > 0 ? `${ratio.toFixed(1)}%` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {categorySummary.length > 0 && (
              <tfoot>
                <tr className="bg-[#f7f9f7] border-t border-[#e1e7e0] font-semibold text-sm">
                  <td className="px-5 py-3 text-[#16211c]">合計（共 {categorySummary.length} 個分類）</td>
                  <td className="px-3 py-3 text-right tnum font-mono">{totals.count}</td>
                  <td className="px-3 py-3 text-right tnum font-mono text-[#c0392b]">{fmt(totals.expense)}</td>
                  <td className="px-3 py-3 text-right tnum font-mono text-[#1f8a52]">{fmt(totals.income)}</td>
                  <td className="px-5 py-3 text-right tnum font-mono text-[#6b7a72]">
                    {totals.expense > 0 ? "100.0%" : "—"}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Panel>
    </div>
  );
}
