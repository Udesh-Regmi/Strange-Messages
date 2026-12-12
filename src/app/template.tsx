"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

import { pageTransition, prefersReducedMotion } from "@/lib/motion";

/** Short fade + 8px rise on navigation (reduced-motion safe via CSS + variants). */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={prefersReducedMotion() ? undefined : pageTransition}
      style={prefersReducedMotion() ? { opacity: 1 } : undefined}
    >
      {children}
    </motion.div>
  );
}
