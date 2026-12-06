import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = { eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode; action?: ReactNode; leading?: ReactNode; className?: string };

export function PageHeader({ eyebrow, title, subtitle, action, leading, className }: Props) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4 border-b border-adm-line pb-5", className)}>
      <div className="flex items-center gap-5">
        {leading}
        <div className="flex flex-col gap-2">
          {eyebrow && <span className="text-xs font-medium uppercase tracking-[.14em] text-adm-accent">{eyebrow}</span>}
          <h1 className="m-0 font-display text-[34px] leading-[1.05] sm:text-[46px]">{title}</h1>
          {subtitle && <div className="text-sm text-adm-muted">{subtitle}</div>}
        </div>
      </div>
      {action}
    </div>
  );
}
