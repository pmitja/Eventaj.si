import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/app/admin/_components/page-header";
import { requireAdminPage } from "@/lib/admin-auth";
import {
  AUDIT_ACTIONS,
  AUDIT_AREAS,
  LEDGER_TABLE_SLUGS,
  formatAuditValue,
  type AuditAction,
  type AuditArea,
} from "@/lib/audit-labels";
import { listAuditActors, listAuditEntries, type AuditEntry } from "@/lib/db/audit-log";
import type { LedgerTableName } from "@/lib/ledger/schema";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 100;

type Search = { podrocje?: string; vrsta?: string; oseba?: string; pred?: string };
type Props = { searchParams: Promise<Search> };

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AuditLogPage({ searchParams }: Props) {
  await requireAdminPage();
  const params = await searchParams;
  const area = one(params.podrocje) as AuditArea | undefined;
  const action = one(params.vrsta) as AuditAction | undefined;
  const actor = one(params.oseba)?.trim() || undefined;
  const before = Number(one(params.pred)) || undefined;
  const filter = {
    area: area && area in AUDIT_AREAS ? area : undefined,
    action: action && action in AUDIT_ACTIONS ? action : undefined,
    actor,
  };

  const [entries, actors] = await Promise.all([listAuditEntries({ ...filter, before, limit: PAGE_SIZE }), listAuditActors()]);
  const href = (changes: Partial<Search>) => {
    const query = new URLSearchParams();
    const next = { podrocje: filter.area, vrsta: filter.action, oseba: filter.actor, ...changes };
    for (const [key, value] of Object.entries(next)) if (value) query.set(key, value);
    const text = query.toString();
    return `/admin/dnevnik${text ? `?${text}` : ""}`;
  };

  return (
    <>
      <PageHeader
        eyebrow="Sledljivost"
        title="Dnevnik sprememb"
        subtitle="Kdo je kdaj kaj vnesel, spremenil ali izbrisal. Pri brisanju ostanejo shranjeni izbrisani podatki."
      />

      <nav aria-label="Filter dnevnika" className="flex flex-col gap-3">
        <ChipRow>
          <Chip href={href({ podrocje: undefined, pred: undefined })} current={!filter.area}>
            Vse
          </Chip>
          {(Object.keys(AUDIT_AREAS) as AuditArea[]).map((key) => (
            <Chip key={key} href={href({ podrocje: key, pred: undefined })} current={filter.area === key}>
              {AUDIT_AREAS[key]}
            </Chip>
          ))}
        </ChipRow>
        <ChipRow small>
          <span className="shrink-0 py-1 pr-1 text-xs uppercase tracking-[.1em] text-adm-faint">Vrsta</span>
          {(Object.keys(AUDIT_ACTIONS) as AuditAction[]).map((key) => (
            <Chip key={key} small href={href({ vrsta: filter.action === key ? undefined : key, pred: undefined })} current={filter.action === key}>
              {AUDIT_ACTIONS[key]}
            </Chip>
          ))}
          {actors.length > 0 && <span className="shrink-0 py-1 pl-3 pr-1 text-xs uppercase tracking-[.1em] text-adm-faint">Oseba</span>}
          {actors.map((name) => (
            <Chip key={name} small href={href({ oseba: filter.actor === name ? undefined : name, pred: undefined })} current={filter.actor === name}>
              {name}
            </Chip>
          ))}
          {filter.actor && !actors.includes(filter.actor) && (
            <Chip small current href={href({ oseba: undefined, pred: undefined })}>
              {filter.actor} ×
            </Chip>
          )}
        </ChipRow>
      </nav>

      {entries === null ? (
        <Notice>
          Dnevnik še ni pripravljen: v bazi ni tabele <code className="rounded bg-adm-sand px-1.5 py-0.5 text-[13px]">audit_log</code>. Zaženi{" "}
          <code className="rounded bg-adm-sand px-1.5 py-0.5 text-[13px]">node --env-file=.env scripts/db-migrate.mjs</code>.
        </Notice>
      ) : entries.length === 0 ? (
        <Notice>{before ? "Starejših vnosov ni." : "Za ta izbor še ni vnosov. Dnevnik beleži spremembe od trenutka, ko je bil vklopljen."}</Notice>
      ) : (
        <div className="flex flex-col gap-8">
          {groupByDay(entries).map(([day, items]) => (
            <section key={day} aria-label={dayHeading(day)} className="flex flex-col gap-3">
              <h2 className="m-0 font-display text-[22px] font-normal leading-tight">{dayHeading(day)}</h2>
              <ol className="m-0 list-none divide-y divide-adm-rule overflow-hidden rounded-[20px] border border-adm-line bg-adm-card p-0">
                {items.map((entry) => (
                  <Row key={entry.id} entry={entry} actorHref={href({ oseba: entry.actor, pred: undefined })} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      {entries && (before || entries.length === PAGE_SIZE) && (
        <div className="flex items-center justify-between text-sm">
          {before ? (
            <Link href={href({ pred: undefined })} className="text-adm-muted underline-offset-4 hover:text-adm-ink hover:underline">
              ← Najnovejši vnosi
            </Link>
          ) : (
            <span />
          )}
          {entries.length === PAGE_SIZE && (
            <Link
              href={href({ pred: String(entries[entries.length - 1].id) })}
              className="rounded-full border border-adm-soft px-4 py-2 text-adm-ink transition-colors hover:border-adm-ink"
            >
              Starejši vnosi →
            </Link>
          )}
        </div>
      )}
    </>
  );
}

function ChipRow({ small, children }: { small?: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:[scrollbar-width:none] sm:flex-wrap",
        small ? "text-[13px]" : "text-sm",
      )}
    >
      {children}
    </div>
  );
}

function Chip({ href, current, small, children }: { href: string; current: boolean; small?: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "shrink-0 whitespace-nowrap rounded-full border transition-colors",
        small ? "px-3 py-1" : "px-3.5 py-1.5",
        current ? "border-adm-ink bg-adm-ink !text-adm-bg" : "border-adm-soft text-adm-muted hover:border-adm-ink hover:!text-adm-ink",
      )}
    >
      {children}
    </Link>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return <p className="m-0 rounded-[20px] border border-dashed border-adm-soft bg-adm-card px-6 py-10 text-center text-sm text-adm-muted">{children}</p>;
}

const actionTone: Record<AuditAction, string> = {
  create: "bg-adm-ok text-adm-ok-fg",
  update: "bg-adm-warn text-adm-warn-fg",
  delete: "bg-adm-no text-adm-no-fg",
  send: "bg-adm-sand text-adm-ink",
  login: "bg-adm-track text-adm-muted",
};

const TIME = new Intl.DateTimeFormat("sl-SI", { timeZone: "Europe/Ljubljana", hour: "2-digit", minute: "2-digit" });
const DAY_KEY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Ljubljana", year: "numeric", month: "2-digit", day: "2-digit" });

function groupByDay(entries: AuditEntry[]) {
  const groups = new Map<string, AuditEntry[]>();
  for (const entry of entries) {
    const key = DAY_KEY.format(new Date(entry.createdAt));
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups.entries()];
}

function dayHeading(day: string) {
  const today = DAY_KEY.format(new Date());
  const yesterday = DAY_KEY.format(new Date(Date.now() - 24 * 60 * 60 * 1000));
  if (day === today) return "Danes";
  if (day === yesterday) return "Včeraj";
  const date = new Date(`${day}T12:00:00Z`);
  const text = date.toLocaleDateString("sl-SI", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Where the thing the entry is about can be seen.
function placeHref(entry: AuditEntry) {
  if (entry.entity.startsWith("ledger:")) {
    const table = entry.entity.slice("ledger:".length);
    if (!entry.year) return "/admin/poslovanje";
    if (table === "year") return `/admin/poslovanje/${entry.year}`;
    const slug = LEDGER_TABLE_SLUGS[table as LedgerTableName];
    return `/admin/poslovanje/${entry.year}${slug ? `/${slug}` : ""}`;
  }
  switch (entry.area) {
    case "inquiries":
      return "/admin";
    case "calendar":
    case "schedule":
      return "/admin/koledar";
    case "settings":
      return "/admin/poslovanje/nastavitve";
    case "accounts":
      return entry.summary === "Spremenjen profil" ? "/admin/profil" : "/admin/poslovanje/nastavitve";
    default:
      return "/admin";
  }
}

function Row({ entry, actorHref }: { entry: AuditEntry; actorHref: string }) {
  const changes = entry.details?.changes ?? [];
  const snapshot = entry.details?.snapshot;
  const ours = entry.actorEmail !== null;

  return (
    <li className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-3 px-4 py-3.5 sm:grid-cols-[56px_minmax(0,1fr)] sm:px-5">
      <time dateTime={new Date(entry.createdAt).toISOString()} className="pt-[3px] text-[13px] tabular text-adm-faint">
        {TIME.format(new Date(entry.createdAt))}
      </time>
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[.06em]", actionTone[entry.action] ?? actionTone.update)}>
            {AUDIT_ACTIONS[entry.action] ?? entry.action}
          </span>
          <span className="min-w-0 break-words text-[15px] leading-snug text-adm-ink">{entry.summary}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-adm-muted">
          {ours ? (
            <Link href={actorHref} className="flex items-center gap-1.5 hover:text-adm-ink" title={entry.actorEmail ?? undefined}>
              <span className="grid size-5 place-items-center rounded-full bg-adm-champagne font-display text-[11px] text-adm-night">
                {entry.actor.charAt(0).toUpperCase()}
              </span>
              {entry.actor}
            </Link>
          ) : (
            <span className="flex items-center gap-1.5">
              <span className="grid size-5 place-items-center rounded-full border border-adm-soft text-[11px] text-adm-faint">
                {entry.actor === "Sistem" ? "⚙" : entry.actor.charAt(0).toUpperCase()}
              </span>
              {entry.actor}
            </span>
          )}
          <span aria-hidden className="text-adm-soft">·</span>
          <Link href={placeHref(entry)} className="underline-offset-4 hover:text-adm-ink hover:underline">
            {AUDIT_AREAS[entry.area] ?? entry.area}
          </Link>
        </div>

        {changes.length > 0 && (
          <ul className="m-0 mt-0.5 flex list-none flex-col gap-1 p-0 text-[13px]">
            {changes.map((item, index) => (
              <li key={index} className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-adm-muted">{item.field}:</span>
                <del className="max-w-full break-words text-adm-faint decoration-adm-soft">{clip(formatAuditValue(item.from))}</del>
                <span aria-hidden className="text-adm-faint">→</span>
                <ins className="max-w-full break-words font-medium text-adm-ink no-underline">{clip(formatAuditValue(item.to))}</ins>
              </li>
            ))}
          </ul>
        )}

        {snapshot !== undefined && snapshot !== null && (
          <details className="group mt-0.5 text-[13px]">
            <summary className="w-fit cursor-pointer select-none text-adm-accent marker:text-adm-soft hover:underline">
              {entry.action === "delete" ? "Izbrisani podatki" : "Vneseni podatki"}
            </summary>
            <div className="mt-2 rounded-xl bg-adm-hover p-3">
              <Snapshot value={snapshot} />
            </div>
          </details>
        )}
      </div>
    </li>
  );
}

function clip(text: string, max = 240) {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

// Columns that say nothing to a person reading the log.
const HIDDEN = new Set(["token", "password_hash", "data", "updated_at", "updated_by"]);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function Snapshot({ value, depth = 0 }: { value: unknown; depth?: number }): ReactNode {
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-adm-faint">—</span>;
    if (value.every((item) => !isRecord(item))) return <span>{formatAuditValue(value)}</span>;
    return (
      <div className="flex flex-col gap-2">
        {value.map((item, index) => (
          <div key={index} className="rounded-lg border border-adm-rule bg-adm-card p-2.5">
            <Snapshot value={item} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }
  if (!isRecord(value)) return <span>{formatAuditValue(value)}</span>;
  // Deep JSON (an offer's generated content) is shown as it is stored.
  if (depth >= 2) {
    return <pre className="m-0 max-h-48 overflow-auto whitespace-pre-wrap break-words text-xs text-adm-sub">{JSON.stringify(value, null, 2)}</pre>;
  }
  const fields = Object.entries(value).filter(([key, item]) => !HIDDEN.has(key) && item !== null && item !== "" && !(Array.isArray(item) && item.length === 0));
  if (fields.length === 0) return <span className="text-adm-faint">—</span>;
  return (
    <dl className="m-0 grid grid-cols-[minmax(90px,max-content)_minmax(0,1fr)] gap-x-4 gap-y-1">
      {fields.map(([key, item]) => (
        <div key={key} className="contents">
          <dt className="text-adm-muted">{key}</dt>
          <dd className="m-0 min-w-0 whitespace-pre-wrap break-words text-adm-ink">
            {isRecord(item) || Array.isArray(item) ? <Snapshot value={item} depth={depth + 1} /> : clip(formatAuditValue(item), 1000)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
