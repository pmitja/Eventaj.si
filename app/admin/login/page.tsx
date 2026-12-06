import Image from "next/image";
import { redirect } from "next/navigation";
import { getAdminUser, homeFor } from "@/lib/admin-auth";
import { LoginForm } from "./login-form";

export default async function AdminLoginPage() {
  const user = await getAdminUser();
  if (user) redirect(homeFor(user));

  // Night ground with the champagne action, like the public site's hero.
  return (
    <main className="adm-on-night grid min-h-dvh place-items-center bg-adm-night px-4 py-16 text-adm-bg">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3.5">
          <Image src="/application/logo.svg" alt="" width={52} height={52} priority className="size-[52px]" />
          <h1 className="m-0 font-display text-[40px] leading-none">Eventaj</h1>
        </div>
        <p className="mt-4 text-sm text-adm-mist">Prijava za pregled povpraševanj in poslovanja.</p>
        <LoginForm />
      </div>
    </main>
  );
}
