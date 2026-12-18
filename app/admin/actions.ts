"use server";

import { redirect } from "next/navigation";
import { authenticate, createSession, destroySession, homeFor } from "@/lib/admin-auth";
import { audit } from "@/lib/audit";

export async function login(_: string | null, formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const user = await authenticate(email, password);
  if (!user) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return "Napačen e-naslov ali geslo";
  }
  await createSession(user.id);
  await audit({ by: { name: user.name, email: user.email }, action: "login", area: "accounts", entity: "account", entityId: user.id, summary: "Prijava v dashboard" });
  redirect(homeFor(user));
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
