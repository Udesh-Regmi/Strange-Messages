"use client";

import React, { useEffect, useState } from "react";
import { getProviders, signIn } from "next-auth/react";
import { motion } from "framer-motion";

import { fadeUp } from "@/lib/motion";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type OAuthProvider = "google";

const PROVIDER_LABELS: Record<OAuthProvider, string> = {
  google: "Continue with Google",
};

export default function OAuthButtons({
  callbackUrl = "/dashboard",
}: {
  callbackUrl?: string;
}) {
  const [providers, setProviders] = useState<OAuthProvider[]>([]);
  const [loading, setLoading] = useState<OAuthProvider | null>(null);

  useEffect(() => {
    let active = true;
    getProviders()
      .then((available) => {
        if (!active || !available) return;
        const names = Object.keys(available).filter(
          (name): name is OAuthProvider => name === "google"
        );
        setProviders(names);
      })
      .catch(() => setProviders([]));
    return () => {
      active = false;
    };
  }, []);

  if (providers.length === 0) {
    return null;
  }

  const handleOAuth = async (provider: OAuthProvider) => {
    setLoading(provider);
    try {
      await signIn(provider, { callbackUrl });
    } finally {
      setLoading(null);
    }
  };

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className="space-y-3"
    >
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Or</span>
        </div>
      </div>

      {providers.map((provider) => (
        <Button
          key={provider}
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => handleOAuth(provider)}
          disabled={loading !== null}
        >
          {loading === provider ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <span className="mr-2 font-bold text-primary">G</span>
          )}
          {PROVIDER_LABELS[provider]}
        </Button>
      ))}
    </motion.div>
  );
}
