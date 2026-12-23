"use client";
import { useMemo } from "react";
import { fmt, fmtNT, monthKey, twDate } from "@/lib/format";
import { PageHeader, Panel, LedgerRule, EmptyRow } from "./ui";
import { useActiveBook, accountNameOf } from "@/lib/hooks";
import type { PageKey } from "@/app/page";
import {
  ArrowUpRight, Bank, Wallet, TrendUp, TrendDown, Coins, Buildings, CurrencyDollar,
} from "@phosphor-icons/react";

export function Dashboard({ onNavigate }: { onNavigate: (p: PageKey) => void }) {
  const { book, stats, totals } = useActiveBook();
  const transactions = book.transactions;

  const now = new Date();
  const curYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const s = useMemo(() => {
    const sum = (list: { amount: number }[]) => list.reduce((a, t) => a + t.amount, 0);
    const inMonth = (ym: string) => transactions.filter((t) => monthKey(t.date) === ym);
    const monthIncome = sum(inMonth(curYM).filter((t) => t.type === "income"));
    const monthExpense = sum(inMonth(curYM).filter((t) => t.type === "expense"));
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevYM = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
    const prevIncome = sum(inMonth(prevYM).filter((t) => t.type === "income"));
    const prevExpense = sum(inMonth(prevYM).filter((t) => t.type === "expense"));
    return {
      monthIncome, monthExpense, monthNet: monthIncome - monthExpense,
      prevIncome, prevExpense, prevNet: prevIncome - prevExpense,
    };
  }, [transactions, curYM, now]);

  const recent = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8),
    [transactions]
  );

  const chartData = useMemo(() => {
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    return months.map((ym) => {
      const inc = transactions.filter((t) => t.type === "income" && monthKey(t.date) === ym).reduce((a, t) => a + t.amount, 0);
      const exp = transactions.filter((t) => t.type === "expense" && monthKey(t.date) === ym).reduce((a, t) => a + t.amount, 0);
      return { ym, inc, exp };
    });
  }, [transactions, now]);
  const maxBar = Math.max(...chartData.flatMap((d) => [d.inc, d.exp]), 1);

  return (
    <div>
      <PageHeader
        title="總覽"
        subtitle={`${book.name}・本月財務概況與近期交易`}
        right={<div className="text-sm text-[#6b7a72] tnum">{now.getFullYear()} 年 {now.getMonth() + 1} 月</div>}
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        <KpiTile
          label="本月收入" value={s.monthIncome} tone="income"
          icon={<TrendUp size={20} />}
          delta={s.monthIncome + s.prevIncome > 0 ? `${s.monthIncome >= s.prevIncome ? "▲" : "▼"} ${fmt(Math.abs(s.monthIncome - s.prevIncome))} 較上月` : "尚無資料"}
        />
        <KpiTile
          label="本月支出" value={s.monthExpense} tone="expense"
          icon={<TrendDown size={20} />}
          delta={s.monthExpense + s.prevExpense > 0 ? `${s.monthExpense >= s.prevExpense ? "▲" : "▼"} ${fmt(Math.abs(s.monthExpense - s.prevExpense))} 較上月` : "尚無資料"}
        />
        <KpiTile
          label="本月淨額" value={s.monthNet} tone={s.monthNet >= 0 ? "income" : "expense"}
          icon={<ArrowUpRight size={20} />}
          delta={s.monthNet >= s.prevNet ? "高於上月" : "低於上月"}
        />
        <KpiTile
          label="目前總餘額" value={totals.totalBalance} tone="neutral"
          icon={<Coins size={20} />}
          delta={`${book.accounts.length} 個帳戶合計`}
        />
      </div>

      {/* 各帳戶餘額卡片 */}
      <div className="mb-8">
        <div className="flex items-end justify-between mb-3">
          <h3 className="font-[var(--font-heading)] font-bold text-[16px] text-[#16211c]">各帳戶餘額</h3>
          <button onClick={() => onNavigate("balances")} className="text-xs text-[#1f6f4f] hover:underline">
            檢視餘額明細 →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {stats.map((st) => (
            <Panel key={st.account.id} className="p-4 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <span className="flex items-center gap-2 text-[13px] text-[#4b5a52] font-medium min-w-0">
                  {st.account.type === "bank"
                    ? <Bank size={16} className="text-[#1f6f4f] shrink-0" />
                    : <CurrencyDollar size={16} className="text-[#8a6508] shrink-0" />}
                  <span className="truncate">{st.account.name}</span>
                </span>
                <span className={`text-[11px] px-1.5 py-0.5 rounded ${st.account.type === "bank" ? "bg-[#1f6f4f]/10 text-[#1f6f4f]" : "bg-[#b8860b]/12 text-[#8a6508]"}`}>
                  {st.account.type === "bank" ? "銀行" : "現金"}
                </span>
              </div>
              <div className={`font-[var(--font-heading)] font-bold text-[22px] tnum leading-none ${st.balance < 0 ? "text-[#c0392b]" : "text-[#16211c]"}`}>
                {fmtNT(st.balance)}
              </div>
              <div className="mt-3 pt-3 border-t border-[#eef2ee] flex justify-between text-[11px] text-[#6b7a72] tnum">
                <span>期初 {fmt(st.account.opening)}</span>
                <span>{st.count} 筆</span>
              </div>
            </Panel>
          ))}
        </div>
      </div>

      {/* 總餘額 + 圖表 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Panel className="p-5 lg:col-span-1 flex flex-col">
          <div className="text-xs text-[#6b7a72] mb-2">全部資產總餘額</div>
          <div className="font-[var(--font-heading)] font-bold text-[32px] tnum text-[#16211c] leading-none">
            {fmtNT(totals.totalBalance)}
          </div>
          <LedgerRule className="mt-4 mb-4" />
          <div className="space-y-2 text-[13px]">
            <Row label="銀行類合計" v={totals.bankBalance} />
            <Row label="現金類合計" v={totals.cashBalance} />
            <Row label="累計收入" v={totals.totalIncome} tone="income" />
            <Row label="累計支出" v={totals.totalExpense} tone="expense" />
          </div>
          <div className="mt-auto pt-4">
            <div className="text-[11px] text-[#9aa8a0] leading-relaxed">
              交易 {transactions.length} 筆・帳戶 {book.accounts.length} 個・分類 {book.categories.income.length + book.categories.expense.length} 項
            </div>
          </div>
        </Panel>

        <Panel className="p-5 lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-[var(--font-heading)] font-bold text-[15px] text-[#16211c]">近 6 個月收支</h3>
            <div className="flex gap-3 text-[12px] text-[#6b7a72]">
              <span className="flex items-center gap-1.5"><i className="inline-block w-2.5 h-2.5 bg-[#1f6f4f] rounded-sm" />收入</span>
              <span className="flex items-center gap-1.5"><i className="inline-block w-2.5 h-2.5 bg-[#d9b84a] rounded-sm" />支出</span>
            </div>
          </div>
          <div className="mt-auto">
            <BarChart data={chartData} max={maxBar} />
          </div>
        </Panel>
      </div>

      {/* Recent transactions */}
      <Panel className="overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e1e7e0]">
          <h3 className="font-[var(--font-heading)] font-bold text-[15px] text-[#16211c]">最近交易</h3>
          <button onClick={() => onNavigate("entry")} className="text-xs text-[#1f6f4f] hover:underline">
            查看全部 →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                <th className="text-left font-medium px-5 py-2.5 w-[104px]">日期</th>
                <th className="text-left font-medium px-3 py-2.5 w-[96px]">分類</th>
                <th className="text-left font-medium px-3 py-2.5">項目</th>
                <th className="text-left font-medium px-3 py-2.5 w-[150px]">帳戶</th>
                <th className="text-right font-medium px-5 py-2.5 w-[140px]">金額</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && <EmptyRow colSpan={5} text="此帳套尚無交易，前往「記帳」新增第一筆" />}
              {recent.map((t) => (
                <tr key={t.id} className="border-t border-[#eef2ee] hover:bg-[#fafcfa]">
                  <td className="px-5 py-3 text-[#6b7a72] tnum">{twDate(t.date)}</td>
                  <td className="px-3 py-3">
                    <span className="inline-block px-2 py-0.5 rounded text-[12px] bg-[#eef2ee] text-[#4b5a52] font-medium">{t.category}</span>
                  </td>
                  <td className="px-3 py-3 text-[#16211c]">{t.description}</td>
                  <td className="px-3 py-3 text-[#6b7a72]">{accountNameOf(book, t.accountId)}</td>
                  <td className="px-5 py-3 text-right">
                    <span className={`tnum font-mono ${t.type === "income" ? "text-[#1f8a52]" : "text-[#c0392b]"}`}>
                      {t.type === "income" ? "+" : "−"}{fmtNT(t.amount).replace("NT$ ", "")}
                    </span>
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

function Row({ label, v, tone }: { label: string; v: number; tone?: "income" | "expense" }) {
  const color = tone === "income" ? "text-[#1f8a52]" : tone === "expense" ? "text-[#c0392b]" : "text-[#16211c]";
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#6b7a72]">{label}</span>
      <span className={`tnum font-mono ${color}`}>{fmtNT(v)}</span>
    </div>
  );
}

function KpiTile({
  label, value, icon, tone, delta,
}: {
  label: string; value: number; icon: React.ReactNode;
  tone: "income" | "expense" | "neutral"; delta: string;
}) {
  const color = tone === "income" ? "text-[#1f8a52]" : tone === "expense" ? "text-[#c0392b]" : "text-[#16211c]";
  const chip = tone === "income" ? "bg-[#1f8a52]/10 text-[#1f8a52]" : tone === "expense" ? "bg-[#c0392b]/10 text-[#c0392b]" : "bg-[#1f6f4f]/10 text-[#1f6f4f]";
  return (
    <Panel className="p-4 md:p-5">
      <div className="flex items-start justify-between mb-3">
        <span className="text-[13px] text-[#6b7a72]">{label}</span>
        <span className={`w-8 h-8 rounded-lg grid place-items-center ${chip}`}>{icon}</span>
      </div>
      <div className={`font-[var(--font-heading)] font-bold text-[22px] md:text-[26px] tnum leading-none ${color}`}>
        {fmtNT(value)}
      </div>
      <div className="mt-2.5 text-[11px] text-[#9aa8a0] tnum">{delta}</div>
    </Panel>
  );
}

function BarChart({ data, max }: { data: { ym: string; inc: number; exp: number }[]; max: number }) {
  return (
    <div className="flex items-end gap-3 h-[190px]">
      {data.map((d) => {
        const hi = Math.max(4, Math.round((d.inc / max) * 100));
        const he = Math.max(4, Math.round((d.exp / max) * 100));
        const m = parseInt(d.ym.slice(5), 10);
        return (
          <div key={d.ym} className="flex-1 flex flex-col items-center gap-2">
            <div className="w-full flex items-end justify-center gap-1.5 h-[150px]">
              <div className="w-1/3 max-w-[18px] bg-[#1f6f4f] rounded-t-sm transition-all" style={{ height: `${hi}%` }} title={`收入 ${fmtNT(d.inc)}`} />
              <div className="w-1/3 max-w-[18px] bg-[#d9b84a] rounded-t-sm transition-all" style={{ height: `${he}%` }} title={`支出 ${fmtNT(d.exp)}`} />
            </div>
            <span className="text-[11px] text-[#6b7a72]">{m}月</span>
          </div>
        );
      })}
    </div>
  );
}
