"use client";

import React, { useState } from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

/**
 * Custom Swiss-Editorial shadcn/ui Tabs primitive (zero default pill gray).
 */
export const Tabs = TabsPrimitive.Root;

export const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "inline-flex flex-wrap items-center border-b border-[#DFE2DE] bg-transparent gap-6",
      className
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

export const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "relative -mb-[1px] inline-flex items-center gap-2 border-b-2 border-transparent py-3 font-mono-data text-xs uppercase tracking-[0.12em] text-[#747C84] transition-colors hover:text-[#101D2C] data-[state=active]:border-[#101D2C] data-[state=active]:font-medium data-[state=active]:text-[#101D2C] focus-visible:outline-none",
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

export const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn("mt-6 focus-visible:outline-none", className)}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

/**
 * Custom Swiss-Editorial shadcn/ui Dialog primitive.
 */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogClose = DialogPrimitive.Close;

/**
 * Technical Tag / Badge with crisp square edges.
 */
export function TechBadge({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: "default" | "ocean" | "signal" | "mist";
  className?: string;
}) {
  const styles =
    tone === "ocean"
      ? "border-[#477D88] bg-[#477D88]/10 text-[#477D88]"
      : tone === "signal"
      ? "border-[#D6A65D] bg-[#D6A65D]/15 text-[#101D2C]"
      : tone === "mist"
      ? "border-[#B8C9C5] bg-[#B8C9C5]/25 text-[#101D2C]"
      : "border-[#DFE2DE] bg-[#ECEDE8] text-[#747C84]";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono-data text-[10px] font-medium uppercase tracking-[0.1em]",
        styles,
        className
      )}
    >
      {children}
    </span>
  );
}

/**
 * Aceternity-inspired subtle pixel-matrix interactive spotlight surface.
 * Reveals crisp 8px pixel-grid dots around the pointer on hover without gradients as fill.
 */
export function PixelSpotlightSurface({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setPos(null)}
      className={cn("relative overflow-hidden", className)}
    >
      {pos && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            backgroundImage: "radial-gradient(#477D88 1px, transparent 1px)",
            backgroundSize: "8px 8px",
            opacity: 0.28,
            maskImage: `radial-gradient(180px circle at ${pos.x}px ${pos.y}px, black, transparent)`,
            WebkitMaskImage: `radial-gradient(180px circle at ${pos.x}px ${pos.y}px, black, transparent)`,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
