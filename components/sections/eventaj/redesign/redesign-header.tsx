"use client";

import { openInquiryDialog } from "@/components/inquiry/inquiry-trigger";
import { ServiceIcon } from "@/components/icons/ServiceIcon";
import { EquipmentIcon } from "@/components/icons/EquipmentIcon";
import { equipmentNavGroups, eventajInfoNav, eventajNav } from "@/content/eventaj/data";
import { useScrolled } from "@/hooks/use-scrolled";
import { cn } from "@/lib/utils";
import { ArrowUpRight, ChevronDown, Menu, Phone, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const services = eventajNav.filter((item) => !("children" in item));
const equipment = eventajNav.find((item) => "children" in item)!;
const equipmentColumns = [
  equipmentNavGroups.filter((group) => group.id !== "poroka"),
  equipmentNavGroups.filter((group) => group.id === "poroka"),
];

const groupTitle = "px-3 pb-2 pt-3 text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--ev-champagne)]";

type Menu = "services" | "equipment";
const menus = [
  { id: "services", label: "Storitve", links: services },
  { id: "equipment", label: equipment.label, links: [equipment] },
] as const;

type MenuProps = { onNavigate: () => void; pathname: string };

function ServiceLinks({ onNavigate, pathname }: MenuProps) {
  return (
    <div className="max-lg:pb-4 lg:max-h-[calc(100dvh-120px)] lg:overflow-y-auto lg:border lg:border-[var(--ev-rule-dark)] lg:border-t-[var(--ev-champagne)] lg:bg-[var(--ev-night)] lg:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]">
      <ul className="lg:p-3">
        {services.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              onClick={onNavigate}
              className="ev-menu-link min-h-12 aria-[current=page]:text-[var(--ev-champagne)]"
            >
              <ServiceIcon name={item.label} />
              <span className="ev-menu-label flex-1 text-[16px] font-medium leading-tight">{item.label}</span>
              {"isNew" in item && item.isNew && (
                <span className="ev-new">
                  <span aria-hidden className="ev-new-dot" />
                  Novo
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EquipmentLinks({ onNavigate, pathname }: MenuProps) {
  return (
    <div className="max-lg:pb-4 lg:max-h-[calc(100dvh-120px)] lg:overflow-y-auto lg:border lg:border-[var(--ev-rule-dark)] lg:border-t-[var(--ev-champagne)] lg:bg-[var(--ev-night)] lg:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]">
      <div className="grid gap-3 sm:grid-cols-2 lg:gap-5 lg:p-4">
        {equipmentColumns.map((groups) => (
          <div key={groups[0].id} className="grid content-start gap-3">
            {groups.map((group) => (
              <div key={group.id}>
                <p className={groupTitle}>{group.label}</p>
                <ul>
                  {equipment.children
                    .filter((child) => child.group === group.id)
                    .map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          aria-current={pathname === child.href ? "page" : undefined}
                          onClick={onNavigate}
                          className="ev-menu-link aria-[current=page]:text-[var(--ev-champagne)]"
                        >
                          <span className="isolate flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--ev-porcelain)] text-[var(--ev-night)] [&_img]:h-6 [&_img]:w-6 [&_svg]:h-[18px] [&_svg]:w-[18px]">
                            <EquipmentIcon icon={child.icon} />
                          </span>
                          <span className="ev-menu-label text-[15px] leading-tight">{child.label}</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </div>
      <Link
        href={equipment.href}
        onClick={onNavigate}
        className="flex items-center justify-between border-t border-[var(--ev-rule-dark)] px-3 py-4 text-[15px] text-[var(--ev-mist)] hover:text-[var(--ev-champagne-hi)] lg:px-7"
      >
        Vsa oprema za dogodke <ArrowUpRight aria-hidden size={18} />
      </Link>
    </div>
  );
}

export function RedesignHeader() {
  const scrolled = useScrolled(40);
  const pathname = usePathname();
  const [overDark, setOverDark] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<Menu | null>(null);
  const triggers = useRef<Record<Menu, HTMLButtonElement | null>>({ services: null, equipment: null });
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const hoverOnly = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const close = useCallback(() => {
    cancelClose();
    setOpenMenu(null);
    setMobileOpen(false);
  }, [cancelClose]);

  useEffect(() => {
    setOverDark(Boolean(document.querySelector("#ev-main section")?.classList.contains("ev-dark")));
    close();
  }, [pathname, close]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    desktop.addEventListener("change", close);
    return () => {
      desktop.removeEventListener("change", close);
      cancelClose();
    };
  }, [cancelClose, close]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!openMenu && !mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (openMenu) {
        setOpenMenu(null);
        triggers.current[openMenu]?.focus();
      } else {
        close();
        mobileTrigger.current?.focus();
      }
    };
    const outside = (event: PointerEvent) => {
      if (!mobileOpen && openMenu && !triggers.current[openMenu]?.parentElement?.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", outside);
    };
  }, [openMenu, mobileOpen, close]);

  const solid = scrolled || mobileOpen || !overDark;
  const inquire = () => {
    close();
    openInquiryDialog();
  };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 text-[var(--ev-porcelain)] transition-[background-color,padding] duration-500",
        solid
          ? "bg-[var(--ev-night)] py-3 shadow-[inset_0_-1px_var(--ev-rule-dark)]"
          : "py-5 md:py-6",
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-[175%] bg-[linear-gradient(180deg,rgba(28,13,23,0.8),rgba(28,13,23,0.6)_32%,rgba(28,13,23,0.18)_70%,transparent)] bg-no-repeat transition-opacity duration-300",
          solid && "opacity-0",
        )}
      />
      <div className="ev-wrap relative flex items-center gap-3 md:gap-5 xl:gap-8">
        <Link
          href="/"
          onClick={close}
          className="flex min-h-11 shrink-0 items-center gap-3"
          aria-label="Eventaj.si, domov"
        >
          <Image
            src="/application/logo.svg"
            alt=""
            width={44}
            height={44}
            priority
            className="h-10 w-10 md:h-11 md:w-11"
          />
          <span className="ev-display text-[23px] leading-none">Eventaj</span>
        </Link>
        <button
          type="button"
          ref={mobileTrigger}
          aria-label={mobileOpen ? "Zapri meni" : "Odpri meni"}
          aria-expanded={mobileOpen}
          aria-controls="ev-navigation"
          onClick={() => (mobileOpen ? close() : setMobileOpen(true))}
          className="order-last flex h-11 w-11 items-center justify-center border border-[var(--ev-rule-dark)] lg:hidden"
        >
          {mobileOpen ? <X aria-hidden size={20} /> : <Menu aria-hidden size={20} />}
        </button>
        <nav
          id="ev-navigation"
          aria-label="Glavna navigacija"
          className={cn(
            "lg:mx-auto lg:block",
            mobileOpen
              ? "fixed inset-x-0 bottom-0 top-[68px] overflow-y-auto bg-[var(--ev-night)] px-[var(--ev-gutter)] pb-12 pt-6 sm:top-[76px] lg:static"
              : "hidden",
          )}
        >
          <ul className="grid lg:flex lg:items-center lg:gap-4 lg:whitespace-nowrap xl:gap-6 2xl:gap-8">
            {menus.map(({ id, label, links }) => {
              const expanded = openMenu === id;
              const active = links.some(({ href }) => pathname === href || pathname.startsWith(href + "/"));
              const Links = id === "services" ? ServiceLinks : EquipmentLinks;
              return (
                <li
                  key={id}
                  className="relative max-lg:border-b max-lg:border-[var(--ev-rule-dark)]"
                  onPointerEnter={(event) => {
                    if (mobileOpen || event.pointerType !== "mouse") return;
                    cancelClose();
                    hoverOnly.current = true;
                    setOpenMenu(id);
                  }}
                  onPointerLeave={(event) => {
                    if (mobileOpen || event.pointerType !== "mouse") return;
                    cancelClose();
                    timer.current = setTimeout(() => setOpenMenu(null), 180);
                  }}
                  onBlur={(event) => {
                    if (!mobileOpen && !event.currentTarget.contains(event.relatedTarget)) {
                      setOpenMenu((current) => current === id ? null : current);
                    }
                  }}
                >
                  <button
                    type="button"
                    ref={(node) => { triggers.current[id] = node; }}
                    aria-expanded={expanded}
                    aria-controls={`ev-${id}-menu`}
                    className="flex min-h-11 w-full items-center justify-between gap-2 py-4 text-[23px] font-medium lg:py-2 lg:text-[15px]"
                    onClick={(event) => {
                      cancelClose();
                      const hover = !mobileOpen && (event.nativeEvent as PointerEvent).pointerType === "mouse";
                      setOpenMenu(expanded && !(hover && hoverOnly.current) ? null : id);
                      hoverOnly.current = false;
                    }}
                  >
                    <span data-active={expanded || active} className="ev-nav-link py-1">{label}</span>
                    <ChevronDown aria-hidden strokeWidth={1.5} className={cn(
                      "h-5 w-5 transition-transform lg:h-4 lg:w-4",
                      expanded && "rotate-180 text-[var(--ev-champagne)]",
                    )} />
                  </button>
                  <div
                    id={`ev-${id}-menu`}
                    data-open={expanded}
                    inert={!expanded}
                    className={cn(
                      "ev-menu lg:absolute lg:top-full lg:pt-4",
                      id === "services" ? "lg:-left-5 lg:w-[342px]" : "lg:-left-32 lg:w-[610px]",
                      !expanded && "max-lg:hidden",
                    )}
                  >
                    <Links pathname={pathname} onNavigate={close} />
                  </div>
                </li>
              );
            })}
            {eventajInfoNav.children.map(({ href, label }) => (
              <li key={href} className="max-lg:border-b max-lg:border-[var(--ev-rule-dark)]">
                <Link
                  href={href}
                  onClick={close}
                  aria-current={pathname === href ? "page" : undefined}
                  className="flex min-h-11 items-center py-4 text-[23px] font-medium lg:py-2 lg:text-[15px]"
                >
                  <span
                    className="ev-nav-link py-1"
                    data-active={pathname === href || pathname.startsWith(href + "/")}
                  >
                    {label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-3 sm:flex lg:hidden">
            <button type="button" onClick={inquire} className="ev-btn ev-btn-primary">
              Pošlji povpraševanje
            </button>
            <a href="tel:+38631285143" className="ev-btn ev-btn-ghost">
              <Phone aria-hidden size={16} />
              031 285 143
            </a>
          </div>
        </nav>
        <a
          href="tel:+38631285143"
          aria-label="Pokliči 031 285 143"
          className="ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ev-champagne)] !text-[var(--ev-night)] md:hidden"
        >
          <Phone aria-hidden strokeWidth={1.75} size={20} />
        </a>
        <a
          href="tel:+38631285143"
          className="ml-auto hidden items-center gap-2 whitespace-nowrap text-[15px] md:flex lg:ml-0 lg:hidden xl:flex"
        >
          <Phone aria-hidden strokeWidth={1.5} size={16} />
          031 285 143
        </a>
        <button
          type="button"
          onClick={inquire}
          className="ev-btn ev-btn-primary min-h-[44px] whitespace-nowrap px-5 max-sm:!hidden"
        >
          Pošlji povpraševanje
        </button>
      </div>
    </header>
  );
}
