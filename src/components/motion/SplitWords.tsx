"use client";

import { motion, useReducedMotion } from "framer-motion";

import { fadeUp, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Splits text by words and reveals each word with a small offset. Plain text for reduced motion. */
export function SplitWords({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const words = text.split(/\s+/).filter(Boolean);

  if (reduceMotion) return <span className={className}>{text}</span>;

  return (
    <motion.span
      className={cn("inline", className)}
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      aria-label={text}
    >
      {words.map((word, index) => (
        <span key={`${word}-${index}`} aria-hidden className="inline-block overflow-hidden align-bottom">
          <motion.span variants={fadeUp} className="inline-block">
            {word}
            {index < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}
