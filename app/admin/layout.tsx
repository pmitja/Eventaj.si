import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FontScope } from "@/components/sections/eventaj/redesign/font-scope";
import { evDisplay, evSans } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import { AdminToaster } from "./_components/admin-toaster";
import { MotionProvider } from "./_components/motion";

export const metadata: Metadata = {
  title: "Admin | Eventaj.si",
  robots: { index: false, follow: false },
};

// Same Red Hat faces as the public site. FontScope also puts the variables on <body>,
// so portalled dialogs, menus and toasts get them.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={cn("admin-root min-h-screen", evDisplay.variable, evSans.variable)}>
      <FontScope />
      <MotionProvider>{children}</MotionProvider>
      <AdminToaster />
    </div>
  );
}
