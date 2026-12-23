"use client";
import { useActiveBook } from "@/lib/hooks";
import { fmt, fmtNT } from "@/lib/format";
import { PageHeader, Panel, SectionTitle, Btn, Badge } from "./ui";
import { Bank, Money, PencilSimple, ArrowRight } from "@phosphor-icons/react";

export function BalancesPage({ onNavigate }: { onNavigate?: (page: "accounts") => void }) {
  const { book, stats, totals } = useActiveBook();

  return (
    <div>
      <PageHeader
        title="銀行與現金餘額"
        subtitle={`${book.name}・各帳戶期初、累計收支與目前餘額`}
      />

      <Panel className="p-6 mb-6 bg-[#0e1a15] text-white border-transparent">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[13px] text-white/60 mb-2">總餘額（全部帳戶）</div>
            <div className="font-[var(--font-heading)] font-bold text-[38px] tnum leading-none">{fmtNT(totals.totalBalance)}</div>
            <div className="text-xs text-white/50 mt-2 tnum">
              期初合計 {fmt(totals.bankOpening + totals.cashOpening)}・累計收入 {fmt(totals.totalIncome)}・累計支出 {fmt(totals.totalExpense)}
            </div>
          </div>
          <div className="flex gap-8">
            <div>
              <div className="text-[12px] text-white/60 mb-1.5">銀行類</div>
              <div className="font-[var(--font-heading)] font-bold text-2xl tnum text-[#8ad9b4]">{fmtNT(totals.bankBalance)}</div>
            </div>
            <div>
              <div className="text-[12px] text-white/60 mb-1.5">現金類</div>
              <div className="font-[var(--font-heading)] font-bold text-2xl tnum text-[#e6cf7c]">{fmtNT(totals.cashBalance)}</div>
            </div>
          </div>
        </div>
      </Panel>

      <SectionTitle index="1" title={`各帳戶餘額（${stats.length} 個帳戶）`} />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        {stats.map((s) => (
          <Panel key={s.account.id} className="p-5 flex flex-col">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-lg grid place-items-center ${s.account.type === "bank" ? "bg-[#e8f1ec] text-[#1f6f4f]" : "bg-[#fbf3d9] text-[#8a6d1f]"}`}>
                  {s.account.type === "bank" ? <Bank size={18} /> : <Money size={18} />}
                </div>
                <div>
                  <div className="font-medium text-[#16211c]">{s.account.name}</div>
                  <Badge tone={s.account.type}>{s.account.type === "bank" ? "銀行" : "現金"}</Badge>
                </div>
              </div>
              <span className="text-[11px] text-[#9aa8a0] tnum">{s.count} 筆</span>
            </div>

            <div className="text-[12px] text-[#6b7a72] mb-1">目前餘額</div>
            <div className={`font-[var(--font-heading)] font-bold text-[24px] tnum leading-none mb-4 ${s.balance < 0 ? "text-[#c0392b]" : "text-[#16211c]"}`}>
              {fmtNT(s.balance)}
            </div>

            <div className="mt-auto grid grid-cols-3 gap-2 text-center text-[11px] border-t border-[#eef2ee] pt-3">
              <div>
                <div className="text-[#9aa8a0] mb-1">期初</div>
                <div className="tnum font-mono text-[#4b5a52]">{fmt(s.account.opening)}</div>
              </div>
              <div>
                <div className="text-[#9aa8a0] mb-1">收入</div>
                <div className="tnum font-mono text-[#1f8a52]">{fmt(s.income)}</div>
              </div>
              <div>
                <div className="text-[#9aa8a0] mb-1">支出</div>
                <div className="tnum font-mono text-[#c0392b]">{fmt(s.expense)}</div>
              </div>
            </div>
          </Panel>
        ))}
      </div>

      <Panel className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-[#4b5a52] leading-relaxed max-w-[60ch]">
          期初餘額與帳戶名稱都在「帳戶管理」維護；調整期初餘額後，餘額、月報表與年匯總表會立即重算。
        </div>
        <Btn variant="outline" size="sm" onClick={() => onNavigate?.("accounts")}>
          <PencilSimple size={15} /> 前往帳戶管理 <ArrowRight size={14} />
        </Btn>
      </Panel>
    </div>
  );
}
