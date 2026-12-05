"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Image from "next/image";
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { useToast } from "./ToastProvider";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface PwaInstallContextValue {
  isInstalled: boolean;
  canNativeInstall: boolean;
  isIos: boolean;
  promptInstall: () => Promise<void>;
}

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null);

export function usePwaInstall() {
  const ctx = useContext(PwaInstallContext);
  if (!ctx) {
    throw new Error("usePwaInstall must be used within PwaInstallProvider");
  }
  return ctx;
}

function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    nav.standalone === true
  );
}

function checkIsIos(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isAppleTouchDevice = /iphone|ipad|ipod/i.test(ua);
  const isIpadOs =
    window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
  return isAppleTouchDevice || isIpadOs;
}

function subscribeStandalone(callback: () => void): () => void {
  const standaloneMq = window.matchMedia("(display-mode: standalone)");
  const fullscreenMq = window.matchMedia("(display-mode: fullscreen)");
  standaloneMq.addEventListener("change", callback);
  fullscreenMq.addEventListener("change", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    standaloneMq.removeEventListener("change", callback);
    fullscreenMq.removeEventListener("change", callback);
    window.removeEventListener("appinstalled", callback);
  };
}

function subscribeStatic(): () => void {
  return () => {};
}

export function PwaInstallProvider({
  children,
  storeName = "شهرزاد",
}: {
  children: ReactNode;
  storeName?: string;
}) {
  const { showToast } = useToast();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [acceptedInstall, setAcceptedInstall] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    checkIsStandalone,
    () => false
  );
  const isIos = useSyncExternalStore(subscribeStatic, checkIsIos, () => false);
  const isInstalled = isStandalone || acceptedInstall;

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {
          // Ignore service worker registration errors in unsupported contexts
        });
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setAcceptedInstall(true);
      setShowGuideModal(false);
      showToast("success", `تم تثبيت تطبيق ${storeName} بنجاح`);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [showToast, storeName]);

  useEffect(() => {
    if (!showGuideModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowGuideModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showGuideModal]);

  const promptInstall = useCallback(async () => {
    if (checkIsStandalone()) {
      setAcceptedInstall(true);
      return;
    }

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        if (choice.outcome === "accepted") {
          setAcceptedInstall(true);
        }
        return;
      } catch {
        setDeferredPrompt(null);
      }
    }

    setShowGuideModal(true);
  }, [deferredPrompt]);

  return (
    <PwaInstallContext.Provider
      value={{
        isInstalled,
        canNativeInstall: deferredPrompt !== null,
        isIos,
        promptInstall,
      }}
    >
      {children}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-modal-title"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-surface text-foreground border border-accent/25 shadow-2xl p-6 pb-8 sm:pb-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              aria-label="إغلاق"
              className="absolute top-4 left-4 w-8 h-8 rounded-full flex items-center justify-center text-foreground/60 hover:text-foreground hover:bg-black/5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-12 h-12 rounded-xl bg-brand border border-accent/30 flex items-center justify-center shrink-0 p-1.5 shadow-sm">
                <Image
                  src="/logo.webp"
                  alt={`شعار ${storeName}`}
                  width={40}
                  height={40}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h2
                  id="pwa-install-modal-title"
                  className="text-lg font-bold text-foreground"
                >
                  تثبيت تطبيق {storeName}
                </h2>
                <p className="text-xs text-foreground/65 mt-0.5">
                  تصفح أسرع ووصول فوري من شاشة جهازك الرئيسية
                </p>
              </div>
            </div>

            {isIos ? (
              <div className="space-y-3 bg-black/[0.03] border border-black/10 rounded-xl p-4 text-sm">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand text-accent text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <p className="text-foreground/85 leading-relaxed">
                    اضغط على أيقونة{" "}
                    <span className="inline-flex items-center gap-1 font-bold text-brand mx-0.5">
                      المشاركة <Share className="w-4 h-4 inline" />
                    </span>{" "}
                    في شريط المتصفح بالأسفل.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand text-accent text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <p className="text-foreground/85 leading-relaxed">
                    مرّر للأسفل واختر{" "}
                    <span className="inline-flex items-center gap-1 font-bold text-brand mx-0.5">
                      إضافة إلى الصفحة الرئيسية <PlusSquare className="w-4 h-4 inline" />
                    </span>{" "}
                    ثم اضغط <strong>إضافة</strong>.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 bg-black/[0.03] border border-black/10 rounded-xl p-4 text-sm">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand text-accent text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <p className="text-foreground/85 leading-relaxed">
                    اضغط على قائمة المتصفح{" "}
                    <span className="inline-flex items-center gap-0.5 font-bold text-brand mx-0.5">
                      <MoreVertical className="w-4 h-4 inline" />
                    </span>{" "}
                    في أعلى المتصفح.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand text-accent text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <p className="text-foreground/85 leading-relaxed">
                    اختر{" "}
                    <span className="inline-flex items-center gap-1 font-bold text-brand mx-0.5">
                      تثبيت التطبيق <Download className="w-4 h-4 inline" />
                    </span>{" "}
                    أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
                  </p>
                </div>
                <p className="text-xs text-foreground/60 pt-1 border-t border-black/10 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 shrink-0 text-accent" />
                  <span>
                    إذا فتحت الرابط من داخل تطبيق تواصل (واتساب/إنستغرام)، افتحه في Chrome أولاً.
                  </span>
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full py-2.5 rounded-xl bg-brand text-accent font-bold text-sm hover:brightness-110 transition-all"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </PwaInstallContext.Provider>
  );
}
