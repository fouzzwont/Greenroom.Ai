import { useEffect, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";

export function CustomCursor() {
  const reducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [visible, setVisible] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const ringX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.4 });
  const ringY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.4 });

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarse) return;

    setEnabled(true);

    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest("button, a, select, input, textarea, [role='button']")
      );
      setHoverInteractive(interactive);
    };

    const handleLeave = () => setVisible(false);

    window.addEventListener("mousemove", handleMove, { passive: true });
    document.addEventListener("mouseleave", handleLeave);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseleave", handleLeave);
    };
  }, [mouseX, mouseY, reducedMotion]);

  if (!enabled || !visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999]" aria-hidden="true">
      {/* Inner crisp green dot */}
      <motion.div
        style={{
          x: mouseX,
          y: mouseY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{ scale: hoverInteractive ? 0.65 : 1 }}
        transition={{ duration: 0.12 }}
        className="fixed top-0 left-0 w-2 h-2 rounded-full bg-[#12A150]"
      />

      {/* Trailing spring ring */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          scale: hoverInteractive ? 1.65 : 1,
          borderColor: hoverInteractive
            ? "rgba(52, 210, 123, 0.85)"
            : "rgba(18, 161, 80, 0.42)",
          backgroundColor: hoverInteractive
            ? "rgba(167, 243, 208, 0.16)"
            : "transparent",
        }}
        transition={{ duration: 0.16 }}
        className="fixed top-0 left-0 w-7 h-7 rounded-full border-[1.5px]"
      />
    </div>
  );
}
