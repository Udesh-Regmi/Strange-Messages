"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { copy } from "@/config/copy";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? copy.common.themeLight : copy.common.themeDark;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("size-9 rounded-lg", className)}
      aria-label={label}
      title={label}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      {mounted ? (
        isDark ? (
          <Sun className="size-4.5" aria-hidden />
        ) : (
          <Moon className="size-4.5" aria-hidden />
        )
      ) : (
        <span className="size-4.5" aria-hidden />
      )}
    </Button>
  );
}
