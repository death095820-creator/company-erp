"use client";
import { useRef, useState } from "react";
import {
  DownloadSimple, UploadSimple, Copy, Check, Info, ArrowsClockwise, Trash,
  ArrowCounterClockwise, FileText, FileXls, Warning, Clock, UserCircle,
  SignIn, SignOut, ShieldWarning,
} from "@phosphor-icons/react";
import { useAppStore, currentUserOf } from "@/lib/store";
import { useActiveBook } from "@/lib/hooks";
import {
  encodeSyncCode, decodeSyncCode, validateBackup, downloadText, exportBookCSV,
  handoverFilename, backupUpdatedAt, backupUpdatedBy, type BackupFile,
} from "@/lib/backup";
import { fmtDateTime } from "@/lib/format";
import { PageHeader, Panel, SectionTitle, Btn, GhostBtn, RedBtn, Modal } from "./ui";

interface SyncPageProps {
  onDone?: () => void;
}

export function SyncPage({ onDone }: SyncPageProps) {
  const user = useAppStore(currentUserOf);
  const { book } = useActiveBook();
  const exportBackup = useAppStore((s) => s.exportBackup);
  const importBackup = useAppStore((s) => s.importBackup);
  const applySyncCode = useAppStore((s) => s.applySyncCode);
  const markHandoverDone = useAppStore((s) => s.markHandoverDone);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const clearDevice = useAppStore((s) => s.clearDevice);

  const fileInput = useRef<HTMLInputElement>(null);
  const [scope, setScope] = useState<"all" | "active">("all");
  const [codeOut, setCodeOut] = useState("");
  const [copied, setCopied] = useState(false);
  const [codeIn, setCodeIn] = useState("");
  const [notice, setNotice] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [pending, setPending] = useState<{
    data: BackupFile;
    source: "file" | "code";
    fileName?: string;
  } | null>(null);
  const [confirmOldOverwrite, setConfirmOldOverwrite] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const totalTx = (user?.books ?? []).reduce((s, b) => s + b.transactions.length, 0);
  const pendingCount = user?.pendingChangesCount ?? 0;
  const localUpdatedAt = user?.lastUpdatedAt;
  const localUpdatedBy = user?.lastUpdatedBy || user?.name || "未知使用者";

  function flash(tone: "ok" | "err", text: string) {
    setNotice({ tone, text });
  }

  function openPending(data: BackupFile, source: "file" | "code", fileName?: string) {
    setConfirmOldOverwrite(false);
    setPending({ data, source, fileName });
  }

  function handleExportJSON(overrideScope?: "all" | "active") {
    const targetScope = overrideScope ?? scope;
    const payload = exportBackup(targetScope);
    const filename = handoverFilename(user?.name ?? "使用者", payload.lastUpdatedAt);
    downloadText(filename, JSON.stringify(payload, null, 2));
    markHandoverDone(payload.lastUpdatedAt);
    flash(
      "ok",
      `已匯出交接檔「${filename}」（${payload.books.length} 個帳套，更新人：${payload.lastUpdatedBy}），未交接提醒已清除。`
    );
  }

  function handleExportCSV(targetBook: NonNullable<typeof book>) {
    exportBookCSV(targetBook);
    flash("ok", `已匯出「${targetBook.name}」的 Excel CSV（共 ${targetBook.transactions.length} 筆交易）。`);
  }

  function handleExportAllCSV() {
    const books = user?.books ?? [];
    if (books.length === 0) return;
    books.forEach((b, idx) => {
      window.setTimeout(() => exportBookCSV(b), idx * 250);
    });
    flash("ok", `已依序匯出全部 ${books.length} 個帳套的 Excel CSV 檔案。`);
  }

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = validateBackup(JSON.parse(String(reader.result ?? "")));
        openPending(parsed, "file", f.name);
      } catch (err) {
        flash("err", err instanceof Error ? err.message : "無法解析備份檔");
      }
    };
    reader.readAsText(f, "utf-8");
  }

  function handleMakeCode() {
    const payload = exportBackup(scope);
    const code = encodeSyncCode(payload);
    setCodeOut(code);
    markHandoverDone(payload.lastUpdatedAt);
    setCopied(false);
    flash("ok", "已產生交接同步碼（可整段複製貼給同事），未交接提醒已清除。");
  }

  async function handleCopy() {
    if (!codeOut) return;
    try {
      await navigator.clipboard.writeText(codeOut);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      flash("err", "瀏覽器不允許自動複製，請手動全選文字複製。");
    }
  }

  function handleParseCode() {
    if (!codeIn.trim()) return flash("err", "請先貼上交接同步碼");
    try {
      const parsed = decodeSyncCode(codeIn);
      openPending(parsed, "code");
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "同步碼格式不正確");
    }
  }

  function commitImport(mode: "replace" | "merge") {
    if (!pending) return;
    const res =
      pending.source === "file"
        ? importBackup(pending.data, mode)
        : applySyncCode(pending.data, mode);
    setPending(null);
    setConfirmOldOverwrite(false);
    setCodeIn("");
    flash(
      "ok",
      mode === "replace"
        ? `已以交接檔覆蓋並載入 ${res.books} 個帳套，共 ${res.added} 筆交易。`
        : `已合併 ${res.books} 個帳套：新增 ${res.added} 筆交易，略過重複 ${res.skipped} 筆。`
    );
    onDone?.();
  }

  // 計算匯入預覽與本機資料的新舊比對
  const pendingComparison = (() => {
    if (!pending) return null;
    const incomingIso = backupUpdatedAt(pending.data);
    const incomingBy = backupUpdatedBy(pending.data);
    const incomingMs = incomingIso ? new Date(incomingIso).getTime() : NaN;
    const localMs = localUpdatedAt ? new Date(localUpdatedAt).getTime() : NaN;
    const hasBothTimes = !Number.isNaN(incomingMs) && !Number.isNaN(localMs);
    const isOlder = hasBothTimes && incomingMs < localMs;
    const isSameTime = hasBothTimes && incomingMs === localMs;
    const diffMinutes = hasBothTimes ? Math.round(Math.abs(localMs - incomingMs) / 60000) : 0;
    const incomingTxCount = pending.data.books.reduce((s, b) => s + b.transactions.length, 0);
    const needsGuard = isOlder || pendingCount > 0;
    return {
      incomingIso,
      incomingBy,
      isOlder,
      isSameTime,
      diffMinutes,
      incomingTxCount,
      needsGuard,
    };
  })();

  function formatDiff(mins: number): string {
    if (mins < 1) return "不到 1 分鐘";
    if (mins < 60) return `${mins} 分鐘`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    if (hrs < 24) return rem > 0 ? `${hrs} 小時 ${rem} 分鐘` : `${hrs} 小時`;
    const days = Math.floor(hrs / 24);
    const remHrs = hrs % 24;
    return remHrs > 0 ? `${days} 天 ${remHrs} 小時` : `${days} 天`;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="多人交接與同步備份"
        subtitle="適合 3 人小團隊透過共用資料夾交換交接檔，完整保留記帳人與最後更新時間，避免蓋錯舊檔。"
      />

      {/* 開工／收工 雙欄快速引導 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#cde0d4] bg-gradient-to-br from-[#f4faf6] to-white p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1f6f4f] bg-[#e5f3eb] px-2.5 py-0.5 rounded-full">
              <SignIn size={13} weight="bold" />
              STEP 1 · 開工前
            </div>
            <h2 className="mt-2.5 text-lg font-bold text-[#16211c]">開工：匯入最新交接檔</h2>
            <p className="mt-1.5 text-sm text-[#4b5a52] leading-relaxed">
              從共用資料夾挑選日期時間最新的 <span className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-[#d5ded7]">流水帳交接_*.json</span> 檔案匯入。匯入前系統會自動比對更新時間，若誤選舊檔會跳出警告。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Btn onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-1.5">
              <UploadSimple size={15} weight="bold" />
              匯入最新交接檔
            </Btn>
            <span className="text-xs text-[#6b7a72]">
              本機目前更新人：<strong className="text-[#16211c]">{localUpdatedBy}</strong>（{fmtDateTime(localUpdatedAt)}）
            </span>
          </div>
        </div>

        <div
          className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
            pendingCount > 0
              ? "border-[#e6c36d] bg-gradient-to-br from-[#fffaf0] to-white"
              : "border-[#d5ded7] bg-white"
          }`}
        >
          <div>
            <div
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                pendingCount > 0
                  ? "text-[#8a5707] bg-[#fcecc8]"
                  : "text-[#4b5a52] bg-[#eef2ee]"
              }`}
            >
              <SignOut size={13} weight="bold" />
              STEP 2 · 收工時
            </div>
            <h2 className="mt-2.5 text-lg font-bold text-[#16211c]">收工：匯出交接檔放回共用資料夾</h2>
            <p className="mt-1.5 text-sm text-[#4b5a52] leading-relaxed">
              記帳結束後按一鍵匯出，檔名會自動標記日期、時間與你的名稱（例如{" "}
              <span className="font-mono text-xs bg-[#f7f9f7] px-1.5 py-0.5 rounded border border-[#e1e7e0]">
                {handoverFilename(user?.name ?? "使用者")}
              </span>
              ），方便下一位同事辨識最新檔案。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Btn onClick={() => handleExportJSON("all")} className="inline-flex items-center gap-1.5">
              <DownloadSimple size={15} weight="bold" />
              一鍵匯出全部交接檔
            </Btn>
            {pendingCount > 0 ? (
              <span className="text-xs font-medium text-[#9a5d07]">
                尚有 {pendingCount} 項未交接變更
              </span>
            ) : (
              <span className="text-xs text-[#1f8a52] font-medium">
                目前無未交接變更
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 本機狀態摘要 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-[#e1e7e0] px-5 py-4">
          <div className="text-xs text-[#6b7a72] flex items-center gap-1.5">
            <UserCircle size={14} className="text-[#1f6f4f]" />
            本機資料最後更新人
          </div>
          <div className="text-base font-semibold text-[#16211c] mt-1.5">{localUpdatedBy}</div>
          <div className="text-xs text-[#6b7a72] mt-1">目前登入：{user?.name}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#e1e7e0] px-5 py-4">
          <div className="text-xs text-[#6b7a72] flex items-center gap-1.5">
            <Clock size={14} className="text-[#1f6f4f]" />
            最後更新時間
          </div>
          <div className="text-base font-semibold text-[#16211c] mt-1.5 tnum font-mono">
            {fmtDateTime(localUpdatedAt)}
          </div>
          <div className="text-xs text-[#6b7a72] mt-1">
            上次交接：{fmtDateTime(user?.lastHandoverAt)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#e1e7e0] px-5 py-4">
          <div className="text-xs text-[#6b7a72]">未交接異動筆數</div>
          <div
            className={`text-base font-semibold mt-1.5 tnum font-mono ${
              pendingCount > 0 ? "text-[#b86f09]" : "text-[#1f8a52]"
            }`}
          >
            {pendingCount > 0 ? `${pendingCount} 項未存檔交接` : "已全部交接"}
          </div>
          <div className="text-xs text-[#6b7a72] mt-1">
            {pendingCount > 0 ? "記帳完請記得匯出交接檔" : "與最後匯出／匯入一致"}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#e1e7e0] px-5 py-4">
          <div className="text-xs text-[#6b7a72]">目前帳套／總交易數</div>
          <div className="text-base font-semibold text-[#16211c] mt-1.5 tnum font-mono">
            {user?.books.length ?? 0} 個帳套 · {totalTx} 筆
          </div>
          <div className="text-xs text-[#6b7a72] mt-1 truncate">使用中：{book?.name ?? "—"}</div>
        </div>
      </div>

      {/* 離線示範提示 */}
      <div className="rounded-xl border border-[#d6e4db] bg-[#eef5f0] px-4 py-3.5 flex items-start gap-3">
        <Info size={18} weight="fill" className="text-[#1f6f4f] shrink-0 mt-0.5" />
        <div className="text-[13px] text-[#264638] leading-relaxed">
          <strong className="font-semibold">離線本機儲存說明：</strong>
          所有帳號與帳目資料都存在這台裝置的瀏覽器本機，不會上傳至遠端伺服器。3 人輪流記帳時，請遵守「開工先匯入最新檔、收工再匯出新檔」的節奏，即可零衝突完成交接。
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-lg px-4 py-3 text-sm border ${
            notice.tone === "ok"
              ? "bg-[#eef7f1] border-[#bcdcc8] text-[#1a5c41]"
              : "bg-[#fdf1ef] border-[#f0c6c1] text-[#a32e22]"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* 匯出 Excel CSV */}
      <Panel>
        <SectionTitle
          index="0"
          title="匯出 Excel 表格（CSV）"
          right={<span className="text-xs text-[#6b7a72]">含記帳人欄位 · UTF-8 BOM 防亂碼</span>}
        />
        <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="text-sm text-[#4b5a52] leading-relaxed max-w-[66ch]">
            匯出目前帳套或全部帳套的完整交易明細為 <strong className="text-[#16211c]">.csv</strong> 檔（欄位包含：帳套名稱、日期、類型、分類、項目、帳戶、記帳人、金額、備註，並附總收入／總支出／淨額摘要）。
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {book && (
              <Btn
                onClick={() => handleExportCSV(book)}
                className="inline-flex items-center gap-1.5"
              >
                <FileXls size={16} weight="bold" />
                匯出目前帳套 Excel CSV
              </Btn>
            )}
            {(user?.books.length ?? 0) > 1 && (
              <GhostBtn
                onClick={handleExportAllCSV}
                className="inline-flex items-center gap-1.5"
              >
                <DownloadSimple size={15} />
                匯出全部帳套 CSV（{user?.books.length} 份）
              </GhostBtn>
            )}
          </div>
        </div>
      </Panel>

      {/* 匯出範圍切換 */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-[#6b7a72]">交接備份範圍：</span>
        <div className="inline-flex rounded-lg border border-[#d5ded7] overflow-hidden bg-white">
          {(
            [
              ["all", `全部帳套（${user?.books.length ?? 0}）`],
              ["active", `僅目前帳套（${book?.name ?? ""}）`],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setScope(v)}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors ${
                scope === v ? "bg-[#1f6f4f] text-white" : "text-[#4b5a52] hover:bg-[#f7f9f7]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 兩種交接方式：JSON 檔案 與 同步碼 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* 方式一：JSON 交接檔 */}
        <Panel className="flex flex-col">
          <SectionTitle
            index="1"
            title="匯出／匯入 JSON 交接備份檔"
            right={<span className="text-xs text-[#6b7a72]">團隊共用資料夾推薦</span>}
          />
          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2.5 text-sm text-[#4b5a52] leading-relaxed">
              <p>
                下載內含「最後更新時間」與「最後更新人」的 JSON 交接檔，檔名自動套用{" "}
                <span className="font-mono text-xs text-[#16211c]">流水帳交接_YYYY-MM-DD_HHmm_使用者.json</span>。
              </p>
              <p className="text-xs text-[#6b7a72]">
                匯入前會自動比對檔案與本機的新舊時間，並可選擇「覆蓋取代」或「合併匯入」。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Btn onClick={() => handleExportJSON()} className="inline-flex items-center gap-1.5">
                <DownloadSimple size={15} weight="bold" />
                匯出交接檔（JSON）
              </Btn>
              <GhostBtn onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-1.5">
                <UploadSimple size={15} />
                匯入交接檔
              </GhostBtn>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleFilePick}
              />
            </div>
          </div>
        </Panel>

        {/* 方式二：同步碼 */}
        <Panel className="flex flex-col">
          <SectionTitle
            index="2"
            title="文字同步碼（LINE / 通訊軟體快傳）"
            right={<span className="text-xs text-[#6b7a72]">免傳檔，直接複製貼上</span>}
          />
          <div className="p-5 flex-1 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Btn onClick={handleMakeCode} className="inline-flex items-center gap-1.5">
                <ArrowsClockwise size={15} />
                產生交接同步碼
              </Btn>
              {codeOut && (
                <GhostBtn onClick={handleCopy} className="inline-flex items-center gap-1.5">
                  {copied ? <Check size={15} className="text-[#1f8a52]" /> : <Copy size={15} />}
                  {copied ? "已複製" : "複製同步碼"}
                </GhostBtn>
              )}
            </div>
            {codeOut && (
              <textarea
                readOnly
                value={codeOut}
                rows={3}
                onFocus={(e) => e.target.select()}
                className="w-full rounded-lg border border-[#d5ded7] bg-[#f7f9f7] p-2.5 text-[11px] font-mono text-[#4b5a52] resize-none"
              />
            )}
            <div className="border-t border-[#eef2ee] pt-3 mt-auto space-y-2">
              <label className="block text-xs text-[#6b7a72]">貼上同事傳來的同步碼：</label>
              <textarea
                value={codeIn}
                onChange={(e) => setCodeIn(e.target.value)}
                rows={2}
                placeholder="L3...."
                className="w-full rounded-lg border border-[#d5ded7] bg-white p-2.5 text-[11px] font-mono text-[#16211c] resize-none focus:outline-none focus:border-[#1f6f4f]"
              />
              <GhostBtn onClick={handleParseCode} className="inline-flex items-center gap-1.5">
                <FileText size={14} />
                檢查同步碼並準備匯入
              </GhostBtn>
            </div>
          </div>
        </Panel>
      </div>

      {/* 資料重置 */}
      <Panel>
        <SectionTitle index="3" title="本機資料維護" />
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-[#4b5a52]">
            清除測試資料或重設範例帳套，不會影響已匯出的交接備份檔。
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <GhostBtn
              onClick={() => {
                resetDemoData();
                flash("ok", "已還原此帳號的示範帳套資料。");
              }}
              className="inline-flex items-center gap-1.5"
            >
              <ArrowCounterClockwise size={14} />
              還原示範資料
            </GhostBtn>
            <RedBtn onClick={() => setConfirmClear(true)} className="inline-flex items-center gap-1.5">
              <Trash size={14} />
              清空本機所有帳號資料
            </RedBtn>
          </div>
        </div>
      </Panel>

      {/* 匯入前比對與防呆確認 Modal */}
      {pending && pendingComparison && (
        <Modal
          title="確認匯入交接資料（版本比對）"
          onClose={() => {
            setPending(null);
            setConfirmOldOverwrite(false);
          }}
        >
          <div className="space-y-4 text-sm">
            {pending.fileName && (
              <div className="text-xs text-[#6b7a72] bg-[#f7f9f7] border border-[#e1e7e0] rounded-lg px-3 py-2 font-mono truncate">
                檔案：{pending.fileName}
              </div>
            )}

            {/* 並排比對：準備匯入 vs 本機目前 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className={`rounded-lg border p-3.5 ${
                  pendingComparison.isOlder
                    ? "bg-[#fdf5f4] border-[#eab6b0]"
                    : "bg-[#f3faf6] border-[#bddccb]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4b5a52]">
                    準備匯入的檔案
                  </span>
                  {pendingComparison.isOlder ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#c0392b] text-white">
                      較舊
                    </span>
                  ) : pendingComparison.isSameTime ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#6b7a72] text-white">
                      時間相同
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#1f8a52] text-white">
                      較新
                    </span>
                  )}
                </div>
                <div className="mt-2 space-y-1 text-xs text-[#4b5a52]">
                  <div>
                    更新人：<strong className="text-[#16211c]">{pendingComparison.incomingBy}</strong>
                  </div>
                  <div>
                    更新時間：
                    <strong className="text-[#16211c] font-mono tnum">
                      {fmtDateTime(pendingComparison.incomingIso)}
                    </strong>
                  </div>
                  <div>
                    內含資料：
                    <strong className="text-[#16211c] tnum">
                      {pending.data.books.length} 個帳套 · {pendingComparison.incomingTxCount} 筆交易
                    </strong>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#e1e7e0] bg-[#f7f9f7] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4b5a52]">
                    本機目前的資料
                  </span>
                  {pendingCount > 0 && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#d48b17] text-white">
                      有未交接變更
                    </span>
                  )}
                </div>
                <div className="mt-2 space-y-1 text-xs text-[#4b5a52]">
                  <div>
                    更新人：<strong className="text-[#16211c]">{localUpdatedBy}</strong>
                  </div>
                  <div>
                    更新時間：
                    <strong className="text-[#16211c] font-mono tnum">
                      {fmtDateTime(localUpdatedAt)}
                    </strong>
                  </div>
                  <div>
                    目前資料：
                    <strong className="text-[#16211c] tnum">
                      {user?.books.length ?? 0} 個帳套 · {totalTx} 筆交易
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* 舊檔警告 */}
            {pendingComparison.isOlder && (
              <div className="rounded-lg border-2 border-[#d9534f] bg-[#fdf1ef] p-3.5 flex items-start gap-2.5 text-[#8f2419]">
                <ShieldWarning size={22} weight="fill" className="text-[#c0392b] shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <div className="font-bold text-sm text-[#a62619]">
                    警告：這份檔案比本機目前的資料還要舊（舊了約 {formatDiff(pendingComparison.diffMinutes)}）！
                  </div>
                  <div>
                    若直接覆蓋取代，本機較新的記帳紀錄將會被還原成舊版本。請確認是否誤選了共用資料夾中的舊交接檔，或改用「合併匯入」。
                  </div>
                </div>
              </div>
            )}

            {/* 本機有未交接變更警告 */}
            {pendingCount > 0 && (
              <div className="rounded-lg border border-[#e6b85c] bg-[#fff7e6] p-3 flex items-start gap-2.5 text-[#6b4d0f]">
                <Warning size={19} weight="fill" className="text-[#c98412] shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <strong className="font-semibold">注意：</strong>
                  本機目前還有 <strong className="tnum font-mono">{pendingCount}</strong> 項尚未匯出交接的變更。若選擇「覆蓋取代」，這些未存檔變更將直接遺失；若需保留請先取消並匯出交接檔，或選擇「合併匯入」。
                </div>
              </div>
            )}

            {/* 二次確認勾選（遇到舊檔或本機有未交接變更時必須勾選才允許覆蓋） */}
            {pendingComparison.needsGuard && (
              <label className="flex items-start gap-2.5 rounded-lg border border-[#e8c6c2] bg-white px-3 py-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={confirmOldOverwrite}
                  onChange={(e) => setConfirmOldOverwrite(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#c0392b]"
                />
                <span className="text-xs text-[#54211b] leading-relaxed">
                  我已核對時間與更新人，了解覆蓋將會取代本機較新／未交接的資料，仍確認要執行「覆蓋取代」。
                </span>
              </label>
            )}

            <div className="text-xs text-[#6b7a72] leading-relaxed">
              請選擇匯入方式：
              <strong className="text-[#16211c]">合併匯入</strong> 會保留現有帳目並補上新交易（重複自動略過）；
              <strong className="text-[#16211c]">覆蓋取代</strong> 會將本機資料完全替換為此交接檔。
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#eef2ee]">
              <GhostBtn
                onClick={() => {
                  setPending(null);
                  setConfirmOldOverwrite(false);
                }}
              >
                取消
              </GhostBtn>
              <Btn onClick={() => commitImport("merge")}>合併匯入（保留本機）</Btn>
              <RedBtn
                onClick={() => commitImport("replace")}
                disabled={pendingComparison.needsGuard && !confirmOldOverwrite}
                className={
                  pendingComparison.needsGuard && !confirmOldOverwrite
                    ? "opacity-45 cursor-not-allowed"
                    : ""
                }
              >
                覆蓋取代本機資料
              </RedBtn>
            </div>
          </div>
        </Modal>
      )}

      {/* 清空本機確認 Modal */}
      {confirmClear && (
        <Modal title="清空這台裝置的所有資料？" onClose={() => setConfirmClear(false)}>
          <div className="space-y-4 text-sm text-[#4b5a52]">
            <p>這會移除瀏覽器中所有帳號與帳套，並還原成初始示範帳號，同時回到登入畫面。請確認已匯出交接備份。</p>
            <div className="flex justify-end gap-2 pt-2">
              <GhostBtn onClick={() => setConfirmClear(false)}>取消</GhostBtn>
              <RedBtn
                onClick={() => {
                  setConfirmClear(false);
                  clearDevice();
                }}
              >
                確認清空
              </RedBtn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
