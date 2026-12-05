"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const authPage = pathname === "/login";

  return (
    <>
      {!authPage && <Navbar />}
      <main
        className={
          authPage
            ? "min-h-screen"
            : "mx-auto max-w-7xl px-4 pb-[calc(5rem_+_env(safe-area-inset-bottom))] pt-[calc(7rem_+_env(safe-area-inset-top))] sm:px-6"
        }
      >
        {children}
      </main>
    </>
  );
}
