"use client";
import { fmtNT } from "@/lib/format";
import { X } from "@phosphor-icons/react";

export function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5 pb-4 border-b border-[#e1e7e0]">
      <div>
        <h1 className="font-[var(--font-heading)] font-bold text-[24px] md:text-[30px] leading-none text-[#16211c] tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-[#6b7a72] text-sm mt-2">{subtitle}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function SectionTitle({
  index,
  title,
  right,
}: {
  index?: string;
  title: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#e1e7e0]">
      <h3 className="font-[var(--font-heading)] font-bold text-[15px] text-[#16211c] flex items-center gap-2">
        {index && (
          <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#1f6f4f]/10 text-[#1f6f4f] text-[11px] tnum font-mono">
            {index}
          </span>
        )}
        {title}
      </h3>
      {right}
    </div>
  );
}

export function LedgerRule({ className = "" }: { className?: string }) {
  return <div className={`ledger-rule ${className}`} />;
}

export function Money({
  value,
  type,
  className = "",
  prefix = true,
}: {
  value: number;
  type?: "income" | "expense";
  className?: string;
  prefix?: boolean;
}) {
  const color =
    type === "income" ? "text-[#1f8a52]" : type === "expense" ? "text-[#c0392b]" : "text-[#16211c]";
  const body = prefix ? fmtNT(value) : fmtSign(value);
  return <span className={`tnum font-mono ${color} ${className}`}>{body}</span>;
}

export function PlainMoney({
  value,
  className = "",
}: {
  value: number;
  className?: string;
}) {
  return (
    <span className={`tnum font-mono ${className}`}>
      {value < 0 ? "−" : ""}NT$ {Math.abs(value).toLocaleString("zh-TW", { maximumFractionDigits: 0 })}
    </span>
  );
}

function fmtSign(v: number) {
  return v.toLocaleString("zh-TW", { maximumFractionDigits: 0 });
}

export function MoneyRight({
  value,
  tone,
  className = "",
}: {
  value: number;
  tone?: "income" | "expense";
  className?: string;
}) {
  const color =
    tone === "income" ? "text-[#1f8a52]" : tone === "expense" ? "text-[#c0392b]" : "text-[#16211c]";
  return (
    <span className={`tnum font-mono text-right ${color} ${className}`}>
      {value < 0 ? "−" : ""}
      {"NT$ " + Math.abs(value).toLocaleString("zh-TW", { maximumFractionDigits: 0 })}
    </span>
  );
}

export function Btn({
  children,
  onClick,
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "outline" | "danger";
  size?: "sm" | "md";
  type?: "button" | "submit";
  className?: string;
  disabled?: boolean;
}) {
  const sizes = size === "sm" ? "px-3 py-1.5 text-[13px]" : "px-4 py-2 text-sm";
  const variants: Record<string, string> = {
    primary: "bg-[#1f6f4f] text-white hover:bg-[#1a5c41] shadow-sm",
    outline: "border border-[#d5ded7] bg-white text-[#16211c] hover:border-[#1f6f4f] hover:text-[#1f6f4f]",
    ghost: "text-[#4b5a52] hover:bg-[#eef2ee]",
    danger: "border border-[#e3b6b1] bg-white text-[#c0392b] hover:bg-[#c0392b] hover:text-white",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${sizes} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

/** 主要動作按鈕（藍綠重點色） */
export function RedBtn(props: React.ComponentProps<typeof Btn>) {
  return <Btn {...props} variant="primary" />;
}

/** 次要按鈕 */
export function GhostBtn({
  danger,
  ...rest
}: React.ComponentProps<typeof Btn> & { danger?: boolean }) {
  return <Btn {...rest} variant={danger ? "danger" : "outline"} />;
}

export function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-xs text-[#6b7a72] mb-1.5">{label}</span>
      {children}
    </label>
  );
}

export function Modal({
  title,
  children,
  onClose,
  wide,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#0e1a15]/60" onClick={onClose} />
      <div
        className={`relative bg-white border border-[#e1e7e0] rounded-xl shadow-xl w-full ${
          wide ? "max-w-2xl" : "max-w-lg"
        } max-h-[88dvh] overflow-y-auto`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e1e7e0] sticky top-0 bg-white rounded-t-xl z-10">
          <h3 className="font-[var(--font-heading)] font-bold text-[16px] text-[#16211c]">{title}</h3>
          <button onClick={onClose} className="text-[#6b7a72] hover:text-[#16211c]" aria-label="關閉">
            <X size={18} weight="bold" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "income" | "expense" | "neutral" | "bank" | "cash";
}) {
  const tones: Record<string, string> = {
    income: "bg-[#1f8a52]/10 text-[#1f8a52]",
    expense: "bg-[#c0392b]/10 text-[#c0392b]",
    neutral: "bg-[#eef2ee] text-[#4b5a52]",
    bank: "bg-[#1f6f4f]/10 text-[#1f6f4f]",
    cash: "bg-[#b8860b]/12 text-[#8a6508]",
  };
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-[12px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="text-center text-[#6b7a72] py-10 text-sm">
        {text}
      </td>
    </tr>
  );
}
