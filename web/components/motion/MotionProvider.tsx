"use client";
import { LazyMotion, MotionConfig } from "framer-motion";

const features = () => import("./features").then(f => f.default);

export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={features}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}