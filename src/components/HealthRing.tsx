import { motion, useReducedMotion } from "motion/react";

interface HealthRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function HealthRing({
  score,
  size = 44,
  strokeWidth = 4,
  label,
}: HealthRingProps) {
  const reducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, score));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 90 ? "#12A150" : clamped >= 75 ? "#D97706" : "#DC2626";

  return (
    <div className="inline-flex items-center gap-2 shrink-0">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-[#0A5C3A]/12 dark:text-[#34D27B]/15"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={
              reducedMotion
                ? { strokeDashoffset }
                : { strokeDashoffset: circumference }
            }
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
        <span className="absolute font-mono text-[10px] font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
          {clamped}%
        </span>
      </div>
      {label && (
        <span className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
          {label}
        </span>
      )}
    </div>
  );
}
