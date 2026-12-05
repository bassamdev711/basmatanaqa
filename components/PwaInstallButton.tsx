"use client";

import { Download, Smartphone } from "lucide-react";
import { usePwaInstall } from "./PwaInstallProvider";

type PwaInstallButtonVariant = "navbar" | "mobileMenu" | "footer";

export default function PwaInstallButton({
  variant = "navbar",
  storeName = "شهرزاد",
  onAfterClick,
}: {
  variant?: PwaInstallButtonVariant;
  storeName?: string;
  onAfterClick?: () => void;
}) {
  const { isInstalled, promptInstall } = usePwaInstall();

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    await promptInstall();
    onAfterClick?.();
  };

  if (variant === "navbar") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={`تثبيت تطبيق ${storeName}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent/15 px-2.5 py-1 md:px-3 md:py-1.5 text-[11px] md:text-xs font-bold text-accent hover:bg-accent hover:text-brand transition-all duration-200 cursor-pointer shrink-0"
      >
        <Download className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" strokeWidth={2} />
        <span className="sm:hidden">تثبيت</span>
        <span className="hidden sm:inline">تثبيت التطبيق</span>
      </button>
    );
  }

  if (variant === "mobileMenu") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center justify-center gap-2 rounded-full border border-accent/60 bg-accent px-6 py-2.5 text-sm font-bold text-brand shadow-md hover:brightness-110 transition-all cursor-pointer"
      >
        <Smartphone className="w-4 h-4 shrink-0" strokeWidth={2} />
        <span>تثبيت تطبيق {storeName}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="mt-6 w-full sm:w-auto inline-flex items-center justify-between gap-3 rounded-xl border border-accent/35 bg-accent/10 px-4 py-3 text-right hover:bg-accent hover:text-brand group transition-all duration-300 cursor-pointer"
    >
      <span className="flex items-center gap-3">
        <span className="w-9 h-9 rounded-lg bg-accent/20 group-hover:bg-brand/15 flex items-center justify-center text-accent group-hover:text-brand transition-colors shrink-0">
          <Smartphone className="w-4 h-4" strokeWidth={2} />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-xs font-bold text-surface group-hover:text-brand transition-colors">
            تثبيت تطبيق {storeName}
          </span>
          <span className="text-[11px] text-surface/70 group-hover:text-brand/80 transition-colors mt-0.5">
            تصفح أسرع بضغطة واحدة
          </span>
        </span>
      </span>
      <Download className="w-4 h-4 text-accent group-hover:text-brand shrink-0 transition-transform group-hover:translate-y-0.5" />
    </button>
  );
}
