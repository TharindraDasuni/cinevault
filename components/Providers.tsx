"use client";

import { MotionConfig } from "framer-motion";
import { LibraryProvider } from "@/components/LibraryProvider";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LibraryProvider>{children}</LibraryProvider>
    </MotionConfig>
  );
}
