import { useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { OrbitingNodesSpinner } from "./GreenroomLogo";

interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  variant?: "primary" | "secondary" | "ghost";
  children: React.ReactNode;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export function MagneticButton({
  loading = false,
  variant = "primary",
  children,
  className = "",
  onClick,
  disabled,
  type = "button",
  ...rest
}: MagneticButtonProps) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 260, damping: 18, mass: 0.4 });
  const springY = useSpring(rawY, { stiffness: 260, damping: 18, mass: 0.4 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reducedMotion || disabled || loading) return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const offsetX = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
    const offsetY = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    rawX.set(Math.max(-8, Math.min(8, offsetX)));
    rawY.set(Math.max(-6, Math.min(6, offsetY)));
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!reducedMotion && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const id = Date.now() + Math.random();
      setRipples((prev) => [
        ...prev,
        { x: e.clientX - rect.left, y: e.clientY - rect.top, id },
      ]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 600);
    }
    onClick?.(e);
  };

  const variantStyle =
    variant === "primary"
      ? "bg-[#12A150] hover:bg-[#0A5C3A] text-white shadow-sm shadow-[#0A5C3A]/15"
      : variant === "secondary"
        ? "bg-white dark:bg-[#0D2D1F] hover:bg-[#F4FBF7] dark:hover:bg-[#123A28] text-[#06281B] dark:text-[#ECFDF5] border border-[#0A5C3A]/20 dark:border-[#34D27B]/25"
        : "bg-transparent hover:bg-[#A7F3D0]/30 dark:hover:bg-[#12A150]/20 text-[#0A5C3A] dark:text-[#A7F3D0]";

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      style={reducedMotion ? undefined : { x: springX, y: springY }}
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D27B] focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${variantStyle} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          initial={{ scale: 0, opacity: 0.45 }}
          animate={{ scale: 4.5, opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          style={{ left: r.x, top: r.y, translateX: "-50%", translateY: "-50%" }}
          className="pointer-events-none absolute w-12 h-12 rounded-full bg-[#A7F3D0]/60"
        />
      ))}

      {loading ? (
        <span className="inline-flex items-center gap-2">
          <OrbitingNodesSpinner className="w-4 h-4" />
          <span>Working...</span>
        </span>
      ) : (
        children
      )}
    </motion.button>
  );
}
