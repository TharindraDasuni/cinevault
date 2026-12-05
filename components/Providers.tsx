"use client";

import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/components/AuthProvider";
import { EntryDialogsProvider } from "@/components/EntryDialogsProvider";
import { LibraryProvider } from "@/components/LibraryProvider";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <LibraryProvider>
          <EntryDialogsProvider>{children}</EntryDialogsProvider>
        </LibraryProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
