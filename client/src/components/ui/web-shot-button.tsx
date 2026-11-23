"use client";

import * as React from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/utils/utils";

export interface WebShotButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: "md" | "lg";
  color?: string;
  reach?: number;
  threads?: number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  disabled?: boolean;
}

const SIZE_VARIANTS = {
  md: "h-11 px-6 text-[14px]",
  lg: "h-14 px-8 text-[16px]",
};

const DEFAULT_COLOR = "#E0242F";

const GLASS_STYLES =
  "bg-white/[0.07] text-foreground backdrop-blur-md backdrop-saturate-150 ring-1 ring-inset ring-white/70 dark:bg-white/[0.05] dark:ring-white/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.95),inset_0_-1px_0_rgb(255_255_255/0.3),inset_0_-12px_18px_-10px_rgb(0_0_0/0.14),inset_0_10px_16px_-8px_rgb(255_255_255/0.55),0_12px_28px_-12px_rgb(0_0_0/0.3),0_1px_3px_rgb(0_0_0/0.1)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-12px_18px_-10px_rgb(0_0_0/0.5),inset_0_10px_16px_-8px_rgb(255_255_255/0.08),0_12px_28px_-12px_rgb(0_0_0/0.7)]";

const FOCUS_STYLES = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const TAP_TRANSITION = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 };

const POINT_COUNT = 16;
const THREAD_SPACING = 17;
const DAMPING = 0.9;
const GRAVITY = 0.05;

/** Calculates relative perceived luminance of a hex or rgb/hsl string */
function getLightness(colorStr: string): number {
  if (colorStr.startsWith("#")) {
    const hex =
      colorStr.length === 4
        ? colorStr
            .slice(1)
            .split("")
            .map((c) => c + c)
            .join("")
        : colorStr.slice(1, 7);
    const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  }
  const match = (colorStr.match(/[\d.]+/g) ?? []).map(Number);
  return match.length >= 3
    ? (0.2126 * match[0] + 0.7152 * match[1] + 0.0722 * match[2]) / 255
    : 0;
}

export const WebShotButton = React.forwardRef<HTMLButtonElement, WebShotButtonProps>(
  (
    {
      size = "lg",
      color,
      reach = 140,
      threads = 5,
      className,
      style,
      children,
      disabled,
      ...props
    },
    forwardedRef
  ) => {
    const reducedMotion = useReducedMotion();
    const buttonRef = React.useRef<HTMLButtonElement | null>(null);
    const containerRef = React.useRef<HTMLSpanElement | null>(null);
    const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

    const setButtonRef = React.useCallback(
      (node: HTMLButtonElement | null) => {
        buttonRef.current = node;
        if (typeof forwardedRef === "function") {
          forwardedRef(node);
        } else if (forwardedRef) {
          (forwardedRef as React.MutableRefObject<HTMLButtonElement | null>).current = node;
        }
      },
      [forwardedRef]
    );

    const tintColor = color === "clear" ? undefined : (color ?? DEFAULT_COLOR);
    const isLight = tintColor ? getLightness(tintColor) > 0.62 : false;

    React.useEffect(() => {
      const btn = buttonRef.current;
      const container = containerRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");

      if (reducedMotion || !btn || !container || !canvas || !ctx) return;

      const threadCount = Math.max(1, Math.round(threads));
      const pad = reach + 24;

      let btnWidth = 0;
      let btnHeight = 0;
      let dpr = 1;
      let strokeColor = "#000";
      let isActive = false;
      let tension = 0;
      let rafId = 0;

      const pointerPos = { x: 0, y: 0, known: false };
      const targetPos = { x: 0, y: 0 };

      // Initialize silk threads with Verlets
      const threadsArray = Array.from({ length: threadCount }, (_, i) => ({
        pts: Array.from({ length: POINT_COUNT }, () => ({ x: 0, y: 0, px: 0, py: 0 })),
        lag: 0.14 + (((i * 37) % 10) / 10) * 0.22,
        ax: 0,
        ay: 0,
        seeded: false,
      }));

      const measure = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        btnWidth = btn.offsetWidth;
        btnHeight = btn.offsetHeight;
        const totalW = btnWidth + pad * 2;
        const totalH = btnHeight + pad * 2;

        Object.assign(canvas.style, {
          width: `${totalW}px`,
          height: `${totalH}px`,
          left: `${-pad}px`,
          top: `${-pad}px`,
        });

        canvas.width = Math.round(totalW * dpr);
        canvas.height = Math.round(totalH * dpr);
      };

      const getLocalPointer = () => {
        const rect = btn.getBoundingClientRect();
        return {
          x: pointerPos.x - (rect.left + rect.width / 2) + pad + btnWidth / 2,
          y: pointerPos.y - (rect.top + rect.height / 2) + pad + btnHeight / 2,
        };
      };

      const getCapsuleNormal = (px: number, py: number) => {
        const radius = Math.min(btnWidth, btnHeight) / 2;
        const centerY = pad + btnHeight / 2;
        const clampX = Math.min(Math.max(px, pad + radius), pad + btnWidth - radius);
        const dx = px - clampX;
        const dy = py - centerY;
        const dist = Math.hypot(dx, dy) || 1e-6;

        return {
          cx: clampX,
          cy: centerY,
          r: radius,
          nx: dx / dist,
          ny: dy / dist,
          dist: dist - radius,
        };
      };

      const kick = () => {
        if (!rafId) {
          rafId = requestAnimationFrame(tick);
        }
      };

      const drawSpline = (pts: { x: number; y: number }[]) => {
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          ctx.quadraticCurveTo(
            pts[i].x,
            pts[i].y,
            (pts[i].x + pts[i + 1].x) / 2,
            (pts[i].y + pts[i + 1].y) / 2
          );
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      };

      const draw = () => {
        ctx.save();
        ctx.strokeStyle = strokeColor;
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = 1.15;

        // Draw main silk strands
        for (const thread of threadsArray) {
          ctx.beginPath();
          drawSpline(thread.pts);
          ctx.stroke();
        }

        // Draw connecting web rungs when tensioned
        if (tension > 0.35) {
          ctx.lineWidth = 0.8;
          ctx.globalAlpha = 0.7 * Math.min(1, (tension - 0.35) * 3);

          for (const ratio of [0.55, 0.78]) {
            const ptIdx = Math.round(ratio * (POINT_COUNT - 1));
            for (let i = 0; i < threadsArray.length - 1; i++) {
              const pA = threadsArray[i].pts[ptIdx];
              const pB = threadsArray[i + 1].pts[ptIdx];
              ctx.beginPath();
              ctx.moveTo(pA.x, pA.y);
              ctx.quadraticCurveTo((pA.x + pB.x) / 2, (pA.y + pB.y) / 2 + 3, pB.x, pB.y);
              ctx.stroke();
            }
          }
        }

        ctx.restore();
      };

      const tick = () => {
        rafId = 0;
        const local = getLocalPointer();
        const cap = getCapsuleNormal(local.x, local.y);
        const inReach =
          pointerPos.known && !btn.disabled && cap.dist > 1 && cap.dist < reach;

        if (inReach && !isActive) {
          strokeColor = getComputedStyle(container).color || strokeColor;
        }

        isActive = inReach;
        if (isActive) {
          targetPos.x = local.x;
          targetPos.y = local.y;
        }

        tension += ((isActive ? 1 : 0) - tension) * (isActive ? 0.1 : 0.2);
        if (!isActive && tension < 0.003) {
          tension = 0;
        }

        const targetCap = getCapsuleNormal(targetPos.x, targetPos.y);
        const tanX = -targetCap.ny;
        const tanY = targetCap.nx;
        const inset = Math.min(6, targetCap.r * 0.5);

        threadsArray.forEach((thread, idx) => {
          const slot = idx - (threadCount - 1) / 2;
          const rootCap = getCapsuleNormal(
            targetCap.cx + targetCap.nx * (targetCap.r - inset) + tanX * slot * THREAD_SPACING,
            targetCap.cy + targetCap.ny * (targetCap.r - inset) + tanY * slot * THREAD_SPACING
          );
          const anchorX = rootCap.cx + rootCap.nx * (rootCap.r - inset);
          const anchorY = rootCap.cy + rootCap.ny * (rootCap.r - inset);

          if (!thread.seeded) {
            thread.ax = anchorX;
            thread.ay = anchorY;
            for (const pt of thread.pts) {
              pt.x = pt.px = anchorX;
              pt.y = pt.py = anchorY;
            }
            thread.seeded = true;
          }

          if (isActive) {
            thread.ax += (anchorX - thread.ax) * 0.3;
            thread.ay += (anchorY - thread.ay) * 0.3;
          }

          const dx = targetPos.x - thread.ax;
          const dy = targetPos.y - thread.ay;
          const dist = Math.hypot(dx, dy) || 1e-6;
          const extent = tension * Math.min(dist, reach + targetCap.r);
          const segmentLen = extent / (POINT_COUNT - 1);
          const pts = thread.pts;

          // Verlet integration
          for (let p = 1; p < pts.length; p++) {
            const pt = pts[p];
            const vx = (pt.x - pt.px) * DAMPING;
            const vy = (pt.y - pt.py) * DAMPING;
            pt.px = pt.x;
            pt.py = pt.y;
            pt.x += vx;
            pt.y += vy + GRAVITY * tension;
          }

          const tip = pts[pts.length - 1];
          tip.x += (thread.ax + (dx / dist) * extent - tip.x) * thread.lag;
          tip.y += (thread.ay + (dy / dist) * extent - tip.y) * thread.lag;

          pts[0].x = pts[0].px = thread.ax;
          pts[0].y = pts[0].py = thread.ay;

          // Relaxation solver
          for (let iter = 0; iter < 6; iter++) {
            for (let p = 1; p < pts.length; p++) {
              const pA = pts[p - 1];
              const pB = pts[p];
              const segDx = pB.x - pA.x;
              const segDy = pB.y - pA.y;
              const curDist = Math.hypot(segDx, segDy) || 1e-6;
              if (curDist <= segmentLen) continue;

              const delta = (curDist - segmentLen) / curDist;
              if (p === 1) {
                pB.x -= segDx * delta;
                pB.y -= segDy * delta;
              } else {
                pA.x += segDx * delta * 0.5;
                pA.y += segDy * delta * 0.5;
                pB.x -= segDx * delta * 0.5;
                pB.y -= segDy * delta * 0.5;
              }
            }
          }
        });

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, btnWidth + pad * 2, btnHeight + pad * 2);

        if (tension > 0.01) {
          draw();
        }

        if (isActive || tension > 0) {
          kick();
        } else {
          for (const thread of threadsArray) {
            thread.seeded = false;
          }
        }
      };

      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch" && e.buttons === 0) return;
        pointerPos.x = e.clientX;
        pointerPos.y = e.clientY;
        pointerPos.known = true;
        if (rafId) return;

        const rect = btn.getBoundingClientRect();
        if (
          e.clientX > rect.left - reach &&
          e.clientX < rect.right + reach &&
          e.clientY > rect.top - reach &&
          e.clientY < rect.bottom + reach
        ) {
          kick();
        }
      };

      const onEnd = (e: PointerEvent) => {
        if (e.pointerType === "touch") {
          pointerPos.known = false;
          kick();
        }
      };

      const onOut = (e: PointerEvent) => {
        if (!e.relatedTarget) {
          pointerPos.known = false;
          kick();
        }
      };

      measure();
      const ro = new ResizeObserver(() => {
        measure();
        kick();
      });
      ro.observe(btn);

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onMove, { passive: true });
      window.addEventListener("pointerup", onEnd, { passive: true });
      window.addEventListener("pointercancel", onEnd, { passive: true });
      document.addEventListener("pointerout", onOut, { passive: true });

      return () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onMove);
        window.removeEventListener("pointerup", onEnd);
        window.removeEventListener("pointercancel", onEnd);
        document.removeEventListener("pointerout", onOut);
      };
    }, [reducedMotion, reach, threads]);

    return (
      <span ref={containerRef} className="relative isolate inline-flex text-foreground">
        {!reducedMotion && (
          <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute -z-10" />
        )}
        <motion.button
          ref={setButtonRef}
          type="button"
          disabled={disabled}
          whileTap={reducedMotion || disabled ? undefined : { scale: 0.96 }}
          transition={TAP_TRANSITION}
          className={cn(
            "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold tracking-[-0.01em]",
            "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.1em] [&_svg]:shrink-0 cursor-pointer",
            GLASS_STYLES,
            FOCUS_STYLES,
            "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            SIZE_VARIANTS[size] || SIZE_VARIANTS.lg,
            className
          )}
          style={
            tintColor
              ? {
                  backgroundColor: `color-mix(in oklab, ${tintColor} 92%, transparent)`,
                  color: isLight ? "#111111" : "#ffffff",
                  ...style,
                }
              : style
          }
          {...(props as HTMLMotionProps<"button">)}
        >
          {/* Specular highlight gloss (top) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[7%] top-[2px] h-[48%] rounded-full bg-gradient-to-b from-white/75 to-white/0 dark:from-white/20"
          />
          {/* Inner bottom glow */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[20%] bottom-[2px] h-[34%] rounded-full bg-gradient-to-t from-white/45 to-white/0 blur-[2px] dark:from-white/10"
          />
          {/* Text content with glass text-shadow */}
          <span
            className={cn(
              "relative inline-flex items-center gap-2",
              tintColor && !isLight
                ? "[text-shadow:0_1px_1px_rgb(0_0_0/0.3)]"
                : tintColor
                ? "[text-shadow:0_1px_0_rgb(255_255_255/0.6)]"
                : "[text-shadow:0_1px_0_rgb(255_255_255/0.5)] dark:[text-shadow:none]"
            )}
          >
            {children}
          </span>
        </motion.button>
      </span>
    );
  }
);

WebShotButton.displayName = "WebShotButton";

export const Component = WebShotButton;
export default WebShotButton;
