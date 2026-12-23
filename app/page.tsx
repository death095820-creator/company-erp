"use client";
import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { AppShell, type PageKey } from "@/components/AppShell";
import { LoginScreen } from "@/components/LoginScreen";
import { Dashboard } from "@/components/Dashboard";
import { EntryPage } from "@/components/EntryPage";
import { MonthlyReport } from "@/components/MonthlyReport";
import { YearlySummary } from "@/components/YearlySummary";
import { CategoryQueryPage, type CategoryQueryInitial } from "@/components/CategoryQueryPage";
import { BalancesPage } from "@/components/BalancesPage";
import { AccountsPage } from "@/components/AccountsPage";
import { SettingsPage } from "@/components/SettingsPage";
import { SyncPage } from "@/components/SyncPage";

export type { PageKey };

export default function Home() {
  const [page, setPage] = useState<PageKey>("dashboard");
  const [categoryQueryInit, setCategoryQueryInit] = useState<CategoryQueryInitial | null>(null);
  const hydrated = useAppStore((s) => s.hydrated);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const hydrate = useAppStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  function openCategoryQuery(year: string, category: string) {
    setCategoryQueryInit({ year, category, nonce: Date.now() });
    setPage("category-query");
  }

  if (!hydrated) {
    return (
      <div className="min-h-[100dvh] grid place-items-center bg-[#f3f5f2] text-sm text-[#6b7a72]">
        正在載入本機資料…
      </div>
    );
  }

  if (!currentUserId) return <LoginScreen />;

  return (
    <AppShell page={page} onNavigate={setPage}>
      {page === "dashboard" && <Dashboard onNavigate={setPage} />}
      {page === "entry" && <EntryPage />}
      {page === "monthly" && <MonthlyReport />}
      {page === "yearly" && <YearlySummary onSelectCategory={openCategoryQuery} />}
      {page === "category-query" && <CategoryQueryPage initial={categoryQueryInit} />}
      {page === "balances" && <BalancesPage onNavigate={setPage} />}
      {page === "accounts" && <AccountsPage />}
      {page === "sync" && <SyncPage />}
      {page === "settings" && <SettingsPage onNavigate={setPage} />}
    </AppShell>
  );
}
