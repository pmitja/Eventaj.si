"use client";

import { useActionState } from "react";
import { login } from "../actions";

const inputClass =
  "h-12 w-full rounded-xl border border-white/20 bg-white/[.06] px-4 text-adm-bg outline-none transition-colors hover:border-white/35 focus:border-adm-champagne focus:bg-white/[.09]";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);

  return (
    <form action={action} className="mt-9 space-y-4">
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-adm-mist" htmlFor="email">E-naslov</label>
        <input id="email" name="email" type="email" autoComplete="username" required className={inputClass} />
      </div>
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-adm-mist" htmlFor="password">Geslo</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-adm-champagne">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="!mt-7 h-[52px] w-full rounded-full bg-adm-champagne px-6 text-[15px] font-semibold text-adm-night transition-colors hover:bg-adm-champagne-hi disabled:opacity-60"
      >
        {pending ? "Prijavljam …" : "Prijava"}
      </button>
    </form>
  );
}
