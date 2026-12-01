import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

interface InteractiveNetworkBgProps {
  reorganizeKey: string | number;
  intensity?: "subtle" | "normal";
}

interface NetNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
}

export function InteractiveNetworkBg({
  reorganizeKey,
  intensity = "normal",
}: InteractiveNetworkBgProps) {
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef = useRef<NetNode[]>([]);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  // Trigger a clean regroup impulse whenever reorganizeKey changes
  useEffect(() => {
    if (reducedMotion) return;
    const nodes = nodesRef.current;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w / 2;
    const cy = h / 2;

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const angle = ((i / Math.max(1, nodes.length)) * Math.PI * 2) + (Math.random() - 0.5) * 0.6;
      const dx = cx - n.x;
      const dy = cy - n.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Brief swirl + inward/outward regroup impulse
      n.vx += Math.cos(angle) * 1.45 + (dx / dist) * 0.55;
      n.vy += Math.sin(angle) * 1.45 + (dy / dist) * 0.55;
    }
  }, [reorganizeKey, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let isHidden = document.hidden;

    const initNodes = (width: number, height: number) => {
      const isMobile = width < 768;
      const count = isMobile ? 24 : 54;
      const list: NetNode[] = [];
      for (let i = 0; i < count; i++) {
        list.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.36,
          vy: (Math.random() - 0.5) * 0.36,
          radius: isMobile ? 2.1 + Math.random() * 1.8 : 2.2 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2,
        });
      }
      nodesRef.current = list;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (nodesRef.current.length === 0) {
        initNodes(w, h);
      }
    };

    resize();

    const drawFrame = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const nodes = nodesRef.current;
      const pointer = pointerRef.current;
      const maxLinkDist = w < 768 ? 115 : 145;
      const pointerDist = 175;
      const baseAlpha = intensity === "subtle" ? 0.55 : 0.85;

      // Update positions if motion is enabled
      if (!reducedMotion) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.phase += 0.012;

          // Gentle attraction toward cursor/touch
          if (pointer.active) {
            const dx = pointer.x - n.x;
            const dy = pointer.y - n.y;
            const d = Math.hypot(dx, dy);
            if (d > 14 && d < pointerDist) {
              const pull = (1 - d / pointerDist) * 0.032;
              n.vx += (dx / d) * pull;
              n.vy += (dy / d) * pull;
            }
          }

          // Subtle ambient drift & damping
          n.vx = n.vx * 0.985 + Math.cos(n.phase) * 0.004;
          n.vy = n.vy * 0.985 + Math.sin(n.phase) * 0.004;

          // Clamp max speed
          const speed = Math.hypot(n.vx, n.vy);
          if (speed > 2.2) {
            n.vx = (n.vx / speed) * 2.2;
            n.vy = (n.vy / speed) * 2.2;
          }

          n.x += n.vx;
          n.y += n.vy;

          if (n.x < 10 || n.x > w - 10) n.vx *= -0.9;
          if (n.y < 10 || n.y > h - 10) n.vy *= -0.9;
          n.x = Math.max(8, Math.min(w - 8, n.x));
          n.y = Math.max(8, Math.min(h - 8, n.y));
        }
      }

      // Draw edges
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > maxLinkDist) continue;

          const distFactor = 1 - d / maxLinkDist;
          let lineAlpha = distFactor * 0.22 * baseAlpha;
          let isNearPointer = false;

          if (pointer.active) {
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const pd = Math.hypot(mx - pointer.x, my - pointer.y);
            if (pd < pointerDist) {
              isNearPointer = true;
              lineAlpha = Math.min(0.65, lineAlpha + (1 - pd / pointerDist) * 0.42);
            }
          }

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = isNearPointer
            ? `rgba(52, 210, 123, ${lineAlpha.toFixed(3)})`
            : `rgba(18, 161, 80, ${lineAlpha.toFixed(3)})`;
          ctx.lineWidth = isNearPointer ? 1.3 : 0.9;
          ctx.stroke();
        }
      }

      // Draw nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        let near = false;
        if (pointer.active) {
          const pd = Math.hypot(n.x - pointer.x, n.y - pointer.y);
          near = pd < pointerDist;
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, near ? n.radius + 1 : n.radius, 0, Math.PI * 2);
        ctx.fillStyle = near
          ? `rgba(52, 210, 123, ${(0.85 * baseAlpha).toFixed(2)})`
          : `rgba(167, 243, 208, ${(0.95 * baseAlpha).toFixed(2)})`;
        ctx.fill();
        ctx.strokeStyle = near
          ? `rgba(10, 92, 58, ${(0.55 * baseAlpha).toFixed(2)})`
          : `rgba(18, 161, 80, ${(0.35 * baseAlpha).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    const loop = () => {
      if (!isHidden) {
        drawFrame();
      }
      if (!reducedMotion) {
        animId = window.requestAnimationFrame(loop);
      }
    };

    if (reducedMotion) {
      drawFrame();
    } else {
      animId = window.requestAnimationFrame(loop);
    }

    const onVisibilityChange = () => {
      isHidden = document.hidden;
    };

    const onMouseMove = (e: MouseEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const onMouseLeave = () => {
      pointerRef.current.active = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) {
        pointerRef.current = { x: t.clientX, y: t.clientY, active: true };
      }
    };
    const onTouchEnd = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      if (animId) window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [intensity, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}
