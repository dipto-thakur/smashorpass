"use client";
import type { ComponentProps } from "react";
import Link from "next/link";
import { m, type HTMLMotionProps } from "framer-motion";

const spring = { type: "spring", stiffness: 600, damping: 20 } as const;
const press = { scale: 0.93 };

export function Tap({ disabled, ...props }: HTMLMotionProps<"button">) {
  return <m.button type="button" whileTap={disabled ? undefined : press} transition={spring} disabled={disabled} {...props} />;
}

const MotionLink = m.create(Link);
export function TapLink(props: ComponentProps<typeof MotionLink>) {
  return <MotionLink whileTap={press} transition={spring} {...props} />;
}