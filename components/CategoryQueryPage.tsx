"use client";
import { useEffect, useMemo, useState } from "react";
import { useActiveBook } from "@/lib/hooks";
import { fmt, fmtNT, todayStr, twDate } from "@/lib/format";
import { downloadCSV } from "@/lib/backup";
import { PageHeader, Panel, SectionTitle, Btn, Badge, EmptyRow } from "./ui";
import {
  DownloadSimple,
  MagnifyingGlass,
  ArrowCounterClockwise,
  X,
  TrendUp,
} from "@phosphor-icons/react";
import type { TxType } from "@/lib/types";

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export interface CategoryQueryInitial {
  year?: string;
  category?: string;
  nonce?: number;
}

export function CategoryQueryPage({ initial }: { initial?: CategoryQueryInitial | null }) {
  const { book } = useActiveBook();

  // 取得帳套內所有有資料的年度（由新到舊）
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const t of book.transactions) {
      const y = t.date.slice(0, 4);
      if (/^\d{4}$/.test(y)) years.add(y);
    }
    const nowYear = String(new Date().getFullYear());
    years.add(nowYear);
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [book.transactions]);

  // 預設年度：目前最新有資料的年度（若無資料則為今年）
  const defaultYear = useMemo(() => {
    const dataYears = book.transactions
      .map((t) => t.date.slice(0, 4))
      .filter((y) => /^\d{4}$/.test(y))
      .sort((a, b) => b.localeCompare(a));
    return dataYears[0] ?? String(new Date().getFullYear());
  }, [book.transactions]);

  // 整理目前帳套所有分類（含自訂分類與歷史交易使用過的分類，去重）
  const allCategories = useMemo(() => {
    const expSet = new Set<string>(book.categories.expense);
    const incSet = new Set<string>(book.categories.income);
    const extraSet = new Set<string>();

    for (const t of book.transactions) {
      if (!t.category) continue;
      if (!expSet.has(t.category) && !incSet.has(t.category)) {
        extraSet.add(t.category);
      }
    }

    const expenseCats = Array.from(expSet);
    const incomeCats = Array.from(incSet).filter((c) => !expSet.has(c));
    const historyCats = Array.from(extraSet);
    const flat = [...expenseCats, ...incomeCats, ...historyCats];

    return { expenseCats, incomeCats, historyCats, flat };
  }, [book.categories, book.transactions]);

  const [year, setYear] = useState<string>(() => initial?.year || defaultYear);
  const [category, setCategory] = useState<string>(() => initial?.category || "all");
  const [keyword, setKeyword] = useState<string>("");
  const [txType, setTxType] = useState<"all" | TxType>("all");
  const [accountId, setAccountId] = useState<string>("all");
  const [bookkeeper, setBookkeeper] = useState<string>("all");

  const bookkeepers = useMemo(() => {
    const s = new Set<string>();
    for (const t of book.transactions) {
      s.add(t.createdBy || "未標記");
    }
    return [...s].sort((a, b) => a.localeCompare(b, "zh-Hant"));
  }, [book.transactions]);

  // 從「年匯總表」跳轉過來時，套用指定年度與分類
  useEffect(() => {
    if (!initial) return;
    if (initial.year) setYear(initial.year);
    if (initial.category) setCategory(initial.category);
    setKeyword("");
    setTxType("all");
    setAccountId("all");
    setBookkeeper("all");
  }, [initial]);

  // 切換帳套時，若先前選的分類或帳戶不在新帳套內，安全重設並同步預設年度
  useEffect(() => {
    if (accountId !== "all" && !book.accounts.some((a) => a.id === accountId)) {
      setAccountId("all");
    }
    if (category !== "all" && !allCategories.flat.includes(category)) {
      setCategory("all");
    }
    if (year !== "all" && !availableYears.includes(year)) {
      setYear(defaultYear);
    }
    if (bookkeeper !== "all" && !bookkeepers.includes(bookkeeper)) {
      setBookkeeper("all");
    }
  }, [book.id, book.accounts, allCategories.flat, availableYears, defaultYear, accountId, category, year, bookkeeper, bookkeepers]);

  const accountMap = useMemo(
    () => new Map(book.accounts.map((a) => [a.id, a.name])),
    [book.accounts]
  );

  // 該年度（或全部年度）整本帳套的總支出（用來計算佔比 %）
  const scopeTotalExpense = useMemo(() => {
    return book.transactions
      .filter((t) => t.type === "expense" && (year === "all" || t.date.startsWith(year)))
      .reduce((sum, t) => sum + t.amount, 0);
  }, [book.transactions, year]);

  // 套用全部篩選條件後的交易（依日期由新到舊排序）
  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return book.transactions
      .filter((t) => {
        if (year !== "all" && !t.date.startsWith(year)) return false;
        if (category !== "all" && t.category !== category) return false;
        if (txType !== "all" && t.type !== txType) return false;
        if (accountId !== "all" && t.accountId !== accountId) return false;
        if (bookkeeper !== "all" && (t.createdBy || "未標記") !== bookkeeper) return false;
        if (kw) {
          const desc = (t.description || "").toLowerCase();
          const note = (t.note || "").toLowerCase();
          const cat = (t.category || "").toLowerCase();
          const bk = (t.createdBy || "").toLowerCase();
          if (!desc.includes(kw) && !note.includes(kw) && !cat.includes(kw) && !bk.includes(kw)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [book.transactions, year, category, txType, accountId, bookkeeper, keyword]);

  // 摘要統計
  const summary = useMemo(() => {
    let expense = 0;
    let income = 0;
    for (const t of filtered) {
      if (t.type === "expense") expense += t.amount;
      else income += t.amount;
    }
    const net = income - expense;
    const expenseRatio = scopeTotalExpense > 0 ? (expense / scopeTotalExpense) * 100 : 0;
    return { expense, income, net, count: filtered.length, expenseRatio };
  }, [filtered, scopeTotalExpense]);

  // 1～12 月每月統計
  const monthly = useMemo(() => {
    const rows = MONTHS.map((m) => ({
      m,
      expense: 0,
      income: 0,
      net: 0,
      count: 0,
    }));
    for (const t of filtered) {
      const mNum = parseInt(t.date.slice(5, 7), 10);
      if (mNum >= 1 && mNum <= 12) {
        const row = rows[mNum - 1];
        if (t.type === "expense") row.expense += t.amount;
        else row.income += t.amount;
        row.count += 1;
      }
    }
    rows.forEach((r) => {
      r.net = r.income - r.expense;
    });
    return rows;
  }, [filtered]);

  const maxMonthlyVal = useMemo(
    () => Math.max(...monthly.flatMap((r) => [r.expense, r.income]), 1),
    [monthly]
  );

  const peakExpenseMonth = useMemo(() => {
    let best: { m: number; expense: number } | null = null;
    for (const r of monthly) {
      if (r.expense > 0 && (!best || r.expense > best.expense)) {
        best = { m: r.m, expense: r.expense };
      }
    }
    return best;
  }, [monthly]);

  const hasCustomFilter =
    year !== defaultYear ||
    category !== "all" ||
    keyword.trim() !== "" ||
    txType !== "all" ||
    accountId !== "all" ||
    bookkeeper !== "all";

  function resetFilters() {
    setYear(defaultYear);
    setCategory("all");
    setKeyword("");
    setTxType("all");
    setAccountId("all");
    setBookkeeper("all");
  }

  function exportFilteredCSV() {
    const yearText = year === "all" ? "全部年度" : `${year}年`;
    const catText = category === "all" ? "全部分類" : category;
    const typeText = txType === "all" ? "全部" : txType === "expense" ? "支出" : "收入";
    const accText = accountId === "all" ? "全部帳戶" : accountMap.get(accountId) ?? "指定帳戶";
    const bkText = bookkeeper === "all" ? "全部記帳人" : bookkeeper;

    const rows: string[][] = [
      ["分類查詢匯出", book.name, "", "", "", "", "", ""],
      [
        "查詢條件",
        `年度：${yearText}`,
        `分類：${catText}`,
        `類型：${typeText}`,
        `帳戶：${accText}`,
        `記帳人：${bkText}`,
        keyword.trim() ? `關鍵字：${keyword.trim()}` : "關鍵字：無",
        "",
      ],
      [],
      ["日期", "類型", "分類", "項目", "帳戶", "記帳人", "金額", "備註"],
    ];

    for (const t of filtered) {
      rows.push([
        t.date,
        t.type === "income" ? "收入" : "支出",
        t.category,
        t.description,
        accountMap.get(t.accountId) ?? "（已刪除帳戶）",
        t.createdBy || "未標記",
        String(t.amount),
        t.note ?? "",
      ]);
    }

    rows.push([]);
    rows.push(["統計合計", `共 ${summary.count} 筆`, "", "", "", "總支出", String(summary.expense), `佔${yearText}總支出 ${summary.expenseRatio.toFixed(1)}%`]);
    rows.push(["", "", "", "", "", "總收入", String(summary.income), ""]);
    rows.push(["", "", "", "", "", "淨額", String(summary.net), ""]);
    rows.push([]);
    rows.push(["月份（1月～12月）", "筆數", "支出", "收入", "淨額", "", "", ""]);
    for (const r of monthly) {
      rows.push([`${r.m}月`, String(r.count), String(r.expense), String(r.income), String(r.net), "", "", ""]);
    }

    const safeBook = (book.name || "未命名帳套").replace(/[\\/:*?"<>|]/g, "_");
    const safeCat = catText.replace(/[\\/:*?"<>|]/g, "_");
    downloadCSV(`分類查詢_${safeBook}_${yearText}_${safeCat}_${todayStr()}.csv`, rows);
  }

  const scopeLabel = year === "all" ? "全部年度" : `${year} 年`;
  const catLabel = category === "all" ? "全部分類" : category;

  return (
    <div>
      <PageHeader
        title="分類查詢"
        subtitle={`${book.name}・${scopeLabel}・${catLabel}年度花費分佈與明細`}
        right={
          <Btn variant="outline" size="sm" onClick={exportFilteredCSV}>
            <DownloadSimple size={15} /> 匯出查詢結果 (Excel CSV)
          </Btn>
        }
      />

      {/* 篩選條件列 */}
      <Panel className="p-4 md:p-5 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          {/* 年度選擇 */}
          <label className="block lg:col-span-2">
            <span className="block text-xs text-[#6b7a72] mb-1.5">年度</span>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="ctl tnum"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y} 年
                </option>
              ))}
              <option value="all">全部年度</option>
            </select>
          </label>

          {/* 分類下拉選單 */}
          <label className="block lg:col-span-2">
            <span className="block text-xs text-[#6b7a72] mb-1.5">分類</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="ctl"
            >
              <option value="all">全部分類</option>
              {allCategories.expenseCats.length > 0 && (
                <optgroup label="支出分類">
                  {allCategories.expenseCats.map((c) => (
                    <option key={`exp-${c}`} value={c}>
                      {c}
                    </option>
                  ))}
                </optgroup>
              )}
              {allCategories.incomeCats.length > 0 && (
                <optgroup label="收入分類">
                  {allCategories.incomeCats.map((c) => (
                    <option key={`inc-${c}`} value={c}>
                      {c}
                    </option>
                  ))}
                </optgroup>
              )}
              {allCategories.historyCats.length > 0 && (
                <optgroup label="歷史交易分類">
                  {allCategories.historyCats.map((c) => (
                    <option key={`his-${c}`} value={c}>
                      {c}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>

          {/* 類型篩選 */}
          <label className="block lg:col-span-2">
            <span className="block text-xs text-[#6b7a72] mb-1.5">類型</span>
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as "all" | TxType)}
              className="ctl"
            >
              <option value="all">全部類型</option>
              <option value="expense">支出</option>
              <option value="income">收入</option>
            </select>
          </label>

          {/* 帳戶篩選 */}
          <label className="block lg:col-span-2">
            <span className="block text-xs text-[#6b7a72] mb-1.5">帳戶</span>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="ctl"
            >
              <option value="all">全部帳戶</option>
              {book.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>

          {/* 記帳人篩選 */}
          <label className="block lg:col-span-2">
            <span className="block text-xs text-[#6b7a72] mb-1.5">記帳人</span>
            <select
              value={bookkeeper}
              onChange={(e) => setBookkeeper(e.target.value)}
              className="ctl"
            >
              <option value="all">全部記帳人</option>
              {bookkeepers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          {/* 關鍵字搜尋 */}
          <label className="block sm:col-span-2 lg:col-span-2">
            <span className="block text-xs text-[#6b7a72] mb-1.5">關鍵字搜尋（項目／備註）</span>
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7a72] pointer-events-none"
              />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="輸入項目名稱或備註…"
                className="ctl !pl-8 !pr-8"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword("")}
                  aria-label="清除關鍵字"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b7a72] hover:text-[#16211c]"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </label>
        </div>

        {hasCustomFilter && (
          <div className="mt-3 pt-3 border-t border-[#eef2ee] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b7a72]">
            <span>
              目前篩選：<strong className="text-[#16211c]">{scopeLabel}</strong> ／{" "}
              <strong className="text-[#16211c]">{catLabel}</strong>
              {txType !== "all" && ` ／ ${txType === "expense" ? "僅支出" : "僅收入"}`}
              {accountId !== "all" && ` ／ ${accountMap.get(accountId) ?? ""}`}
              {bookkeeper !== "all" && ` ／ 記帳人：${bookkeeper}`}
              {keyword.trim() && ` ／ 關鍵字「${keyword.trim()}」`}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[#1f6f4f] hover:underline font-medium"
            >
              <ArrowCounterClockwise size={13} /> 重設篩選
            </button>
          </div>
        )}
      </Panel>

      {/* 統計摘要卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Panel className="p-5">
          <div className="text-[13px] text-[#6b7a72] mb-2">總支出</div>
          <div className="font-[var(--font-heading)] font-bold text-[22px] tnum leading-none text-[#c0392b]">
            {fmtNT(summary.expense)}
          </div>
          <div className="text-[11px] text-[#8a9990] mt-2 truncate">{scopeLabel}・{catLabel}</div>
        </Panel>

        <Panel className="p-5">
          <div className="text-[13px] text-[#6b7a72] mb-2">總收入</div>
          <div className="font-[var(--font-heading)] font-bold text-[22px] tnum leading-none text-[#1f8a52]">
            {fmtNT(summary.income)}
          </div>
          <div className="text-[11px] text-[#8a9990] mt-2 truncate">{scopeLabel}・{catLabel}</div>
        </Panel>

        <Panel className="p-5">
          <div className="text-[13px] text-[#6b7a72] mb-2">淨額</div>
          <div
            className={`font-[var(--font-heading)] font-bold text-[22px] tnum leading-none ${
              summary.net >= 0 ? "text-[#1f8a52]" : "text-[#c0392b]"
            }`}
          >
            {summary.net < 0 ? "−" : ""}
            {fmtNT(Math.abs(summary.net))}
          </div>
          <div className="text-[11px] text-[#8a9990] mt-2">收入 − 支出</div>
        </Panel>

        <Panel className="p-5">
          <div className="text-[13px] text-[#6b7a72] mb-2">交易筆數</div>
          <div className="font-[var(--font-heading)] font-bold text-[22px] tnum leading-none text-[#16211c]">
            {summary.count.toLocaleString("zh-TW")} <span className="text-sm font-normal text-[#6b7a72]">筆</span>
          </div>
          <div className="text-[11px] text-[#8a9990] mt-2">符合目前篩選條件</div>
        </Panel>

        <Panel className="p-5">
          <div className="text-[13px] text-[#6b7a72] mb-2">佔該年度總支出比例</div>
          <div className="font-[var(--font-heading)] font-bold text-[22px] tnum leading-none text-[#1f6f4f]">
            {summary.expenseRatio.toFixed(1)}%
          </div>
          <div className="text-[11px] text-[#8a9990] mt-2 tnum truncate">
            {scopeLabel}總支出 {fmtNT(scopeTotalExpense)}
          </div>
        </Panel>
      </div>

      {/* 每月統計圖表與明細（1月～12月） */}
      <Panel className="overflow-hidden mb-6">
        <SectionTitle
          index="1"
          title={`每月分佈（1月～12月）`}
          right={
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {peakExpenseMonth && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#c0392b]/10 text-[#c0392b] font-medium tnum">
                  <TrendUp size={13} />
                  支出最高：{peakExpenseMonth.m}月（{fmtNT(peakExpenseMonth.expense)}）
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-[#6b7a72]">
                <i className="w-2.5 h-2.5 rounded-sm bg-[#c0392b]" /> 支出
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#6b7a72]">
                <i className="w-2.5 h-2.5 rounded-sm bg-[#1f8a52]" /> 收入
              </span>
            </div>
          }
        />

        {/* 長條圖（1月～12月） */}
        <div className="p-5 border-b border-[#eef2ee]">
          {year === "all" && (
            <div className="text-xs text-[#6b7a72] mb-3">
              目前為「全部年度」，以下圖表為跨年度 1～12 月加總分佈。
            </div>
          )}
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-[180px] pt-6">
            {monthly.map((r) => {
              const expPct = r.expense > 0 ? Math.max((r.expense / maxMonthlyVal) * 100, 4) : 0;
              const incPct = r.income > 0 ? Math.max((r.income / maxMonthlyVal) * 100, 4) : 0;
              const isPeak = peakExpenseMonth?.m === r.m;
              return (
                <div key={r.m} className="flex flex-col items-center h-full justify-end group">
                  <div className="text-[10px] tnum font-mono text-[#6b7a72] mb-1 truncate max-w-full">
                    {r.expense > 0
                      ? fmt(r.expense)
                      : r.income > 0
                      ? `+${fmt(r.income)}`
                      : ""}
                  </div>
                  <div className="w-full flex-1 flex items-end justify-center gap-1 px-0.5">
                    {txType !== "income" && (
                      <div
                        title={`${r.m}月支出：${fmtNT(r.expense)}`}
                        className={`w-full max-w-[18px] rounded-t transition-all ${
                          isPeak ? "bg-[#c0392b]" : "bg-[#c0392b]/75 group-hover:bg-[#c0392b]"
                        }`}
                        style={{ height: `${expPct}%` }}
                      />
                    )}
                    {txType !== "expense" && (
                      <div
                        title={`${r.m}月收入：${fmtNT(r.income)}`}
                        className="w-full max-w-[18px] rounded-t bg-[#1f8a52]/80 group-hover:bg-[#1f8a52] transition-all"
                        style={{ height: `${incPct}%` }}
                      />
                    )}
                  </div>
                  <div
                    className={`mt-2 text-xs tnum ${
                      isPeak ? "font-bold text-[#c0392b]" : "text-[#4b5a52]"
                    }`}
                  >
                    {r.m}月
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 1～12 月明細表 */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                <th className="text-left font-medium px-5 py-2.5 w-[90px]">月份</th>
                <th className="text-right font-medium px-3 py-2.5 w-[70px]">筆數</th>
                <th className="text-right font-medium px-3 py-2.5">支出</th>
                <th className="text-right font-medium px-3 py-2.5">收入</th>
                <th className="text-right font-medium px-3 py-2.5">淨額</th>
                <th className="text-right font-medium px-5 py-2.5 w-[130px]">佔查詢支出</th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((r) => {
                const isPeak = peakExpenseMonth?.m === r.m;
                const share = summary.expense > 0 ? (r.expense / summary.expense) * 100 : 0;
                return (
                  <tr
                    key={r.m}
                    className={`border-t border-[#eef2ee] hover:bg-[#fafcfa] ${
                      isPeak ? "bg-[#fff8f7]" : ""
                    }`}
                  >
                    <td className="px-5 py-2.5 font-medium text-[#16211c] whitespace-nowrap">
                      {r.m} 月
                      {isPeak && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-[#c0392b]/10 text-[#c0392b] font-semibold">
                          最高
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right tnum font-mono text-[#6b7a72]">
                      {r.count || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right tnum font-mono text-[#c0392b]">
                      {r.expense ? fmt(r.expense) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right tnum font-mono text-[#1f8a52]">
                      {r.income ? fmt(r.income) : "—"}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right tnum font-mono font-medium ${
                        r.net > 0 ? "text-[#1f8a52]" : r.net < 0 ? "text-[#c0392b]" : "text-[#9aa8a0]"
                      }`}
                    >
                      {r.count ? fmt(r.net) : "—"}
                    </td>
                    <td className="px-5 py-2.5 text-right tnum font-mono text-[#6b7a72]">
                      {r.expense > 0 ? `${share.toFixed(1)}%` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#f7f9f7] border-t border-[#e1e7e0] font-semibold text-sm">
                <td className="px-5 py-3 text-[#16211c]">合計</td>
                <td className="px-3 py-3 text-right tnum font-mono">{summary.count}</td>
                <td className="px-3 py-3 text-right tnum font-mono text-[#c0392b]">
                  {fmt(summary.expense)}
                </td>
                <td className="px-3 py-3 text-right tnum font-mono text-[#1f8a52]">
                  {fmt(summary.income)}
                </td>
                <td
                  className={`px-3 py-3 text-right tnum font-mono ${
                    summary.net >= 0 ? "text-[#1f8a52]" : "text-[#c0392b]"
                  }`}
                >
                  {fmt(summary.net)}
                </td>
                <td className="px-5 py-3 text-right tnum font-mono text-[#6b7a72]">
                  {summary.expense > 0 ? "100.0%" : "—"}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Panel>

      {/* 詳細交易明細列表 */}
      <Panel className="overflow-hidden">
        <SectionTitle
          index="2"
          title="詳細交易明細"
          right={
            <span className="text-xs text-[#6b7a72] tnum">
              共 {filtered.length} 筆（依日期由新到舊）
            </span>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#f7f9f7] text-[#6b7a72] text-xs">
                <th className="text-left font-medium px-5 py-2.5 whitespace-nowrap">日期</th>
                <th className="text-left font-medium px-3 py-2.5 whitespace-nowrap">類型</th>
                <th className="text-left font-medium px-3 py-2.5 whitespace-nowrap">分類</th>
                <th className="text-left font-medium px-3 py-2.5">項目</th>
                <th className="text-left font-medium px-3 py-2.5 whitespace-nowrap">帳戶</th>
                <th className="text-left font-medium px-3 py-2.5 whitespace-nowrap">記帳人</th>
                <th className="text-right font-medium px-3 py-2.5 whitespace-nowrap">金額</th>
                <th className="text-left font-medium px-5 py-2.5">備註</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <EmptyRow colSpan={8} text="找不到符合目前篩選條件的交易明細" />
              )}
              {filtered.map((t) => (
                <tr key={t.id} className="border-t border-[#eef2ee] hover:bg-[#fafcfa]">
                  <td className="px-5 py-2.5 tnum font-mono text-[#4b5a52] whitespace-nowrap">
                    {twDate(t.date)}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <Badge tone={t.type}>{t.type === "income" ? "收入" : "支出"}</Badge>
                  </td>
                  <td className="px-3 py-2.5 text-[#16211c] font-medium whitespace-nowrap">
                    {t.category}
                  </td>
                  <td className="px-3 py-2.5 text-[#16211c]">{t.description}</td>
                  <td className="px-3 py-2.5 text-[#4b5a52] whitespace-nowrap">
                    {accountMap.get(t.accountId) ?? "（已刪除帳戶）"}
                  </td>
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
                  <td
                    className={`px-3 py-2.5 text-right tnum font-mono font-semibold whitespace-nowrap ${
                      t.type === "income" ? "text-[#1f8a52]" : "text-[#c0392b]"
                    }`}
                  >
                    {t.type === "income" ? "+" : "−"}
                    {fmt(t.amount)}
                  </td>
                  <td className="px-5 py-2.5 text-[#6b7a72] text-xs">{t.note || "—"}</td>
                </tr>
              ))}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr className="bg-[#f7f9f7] border-t border-[#e1e7e0] font-semibold text-sm">
                  <td className="px-5 py-3 text-[#16211c]" colSpan={3}>
                    合計（共 {summary.count} 筆）
                  </td>
                  <td className="px-3 py-3 text-xs font-normal text-[#6b7a72]" colSpan={3}>
                    支出 {fmtNT(summary.expense)} ／ 收入 {fmtNT(summary.income)}
                  </td>
                  <td
                    className={`px-3 py-3 text-right tnum font-mono whitespace-nowrap ${
                      summary.net >= 0 ? "text-[#1f8a52]" : "text-[#c0392b]"
                    }`}
                  >
                    {summary.net < 0 ? "−" : ""}
                    {fmtNT(Math.abs(summary.net))}
                  </td>
                  <td className="px-5 py-3 text-xs font-normal text-[#6b7a72]">淨額</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Panel>
    </div>
  );
}
