"use client";

import React from "react";
import { motion } from "framer-motion";

import { copy } from "@/config/copy";
import { fadeUp, scaleIn, staggerContainer } from "@/lib/motion";

type AuthCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
};


export default function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: AuthCardProps) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-12">
      <motion.div
        variants={scaleIn}
        initial="hidden"
        animate="show"
        className="w-full max-w-md"
      >
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="rounded-lg border border-border bg-card p-7 shadow-card sm:p-9"
        >
          <motion.div variants={fadeUp} className="mb-6 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-muted px-3 py-1 text-caption font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success" aria-hidden />
              {copy.auth.cardEyebrow}
            </span>
            <h1 className="text-balance mt-4 font-display text-h1 text-foreground">
              {title}
            </h1>
            {subtitle ? (
              <p className="text-balance mt-2 text-small text-muted-foreground">
                {subtitle}
              </p>
            ) : null}
          </motion.div>

          <motion.div variants={fadeUp}>{children}</motion.div>

          {footer ? (
            <motion.div
              variants={fadeUp}
              className="mt-6 text-center text-sm text-muted-foreground"
            >
              {footer}
            </motion.div>
          ) : null}
        </motion.div>
      </motion.div>
    </div>
  );
}
