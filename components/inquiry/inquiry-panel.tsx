"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, X } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function InquiryPanel({
  children, onClose, onBack, closeLabel = "Zapri", label, step, footer,
}: {
  children: ReactNode;
  onClose: () => void;
  onBack?: () => void;
  closeLabel?: string;
  label: string;
  step?: number;
  footer?: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    panel.current?.focus({ preventScroll: true });
  }, [step]);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="ev-inquiry-overlay ev-tokens ev-dialog-tokens fixed inset-0 z-[100] flex h-dvh items-center justify-center bg-[rgba(20,17,15,0.55)] backdrop-blur-md md:p-4">
          <Dialog.Content
            ref={panel}
            aria-modal="true"
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              // Several entry points open this panel without a shared Dialog.Trigger.
              opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
              event.preventDefault();
              panel.current?.focus({ preventScroll: true });
            }}
            onCloseAutoFocus={() => opener.current?.focus({ preventScroll: true })}
            className="flex h-full max-h-full w-full min-w-0 flex-col overflow-hidden bg-[var(--ev-white)] pt-[env(safe-area-inset-top)] text-[var(--ev-night)] shadow-2xl outline-none [color-scheme:light] md:h-auto md:max-h-[90dvh] md:max-w-[680px] md:rounded-[20px]"
          >
            <div className="shrink-0">
              <div className="grid grid-cols-[44px_1fr_44px] items-center px-3 py-1 md:px-6 md:py-2">
                {onBack && (
                  <button type="button" aria-label="Nazaj" onClick={onBack} className="grid size-11 place-items-center rounded-full hover:bg-[var(--ev-porcelain)]">
                    <ArrowLeft size={21} />
                  </button>
                )}
                <span className="col-start-2 text-center text-sm font-medium">{label}</span>
                <Dialog.Close aria-label={closeLabel} className="grid size-11 place-items-center rounded-full hover:bg-[var(--ev-porcelain)]">
                  <X size={21} />
                </Dialog.Close>
              </div>
              {step && (
                <div className="flex gap-1" aria-hidden="true">
                  {[1, 2, 3].map((item) => (
                    <span key={item} className={cn("h-[3px] flex-1 transition-colors", item <= step ? "bg-[var(--ev-wine)]" : "bg-[var(--ev-rule)]")} />
                  ))}
                </div>
              )}
            </div>
            <div ref={body} className="relative min-h-0 flex-auto overflow-x-hidden overflow-y-auto overscroll-contain px-5 py-6 md:px-10 md:py-8">
              {children}
            </div>
            {footer && (
              <div className="ev-inquiry-footer shrink-0 border-t border-[var(--ev-rule)] px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 md:px-10 md:py-5">
                {footer}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const actionClass = "inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--ev-night)] px-5 text-sm font-semibold text-[var(--ev-white)] transition hover:bg-[var(--ev-night-3)] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[var(--ev-porcelain)] disabled:text-[var(--ev-stone)] sm:px-7";
