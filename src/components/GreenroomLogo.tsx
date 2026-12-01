import { motion, useReducedMotion } from "motion/react";
import { EASE_SMOOTH, SPRING_BOUNCE } from "../motion/variants";

interface GreenroomLogoProps {
  mode?: "splash" | "settled";
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  showTagline?: boolean;
  layoutIdMark?: string;
  layoutIdWordmark?: string;
}

const WORDMARK_LETTERS = "Greenroom".split("");
const TAGLINE_WORDS = "Where everything gets ready before it goes live.".split(" ");

export function GreenroomLogo({
  mode = "settled",
  size = "md",
  showWordmark = true,
  showTagline = false,
  layoutIdMark,
  layoutIdWordmark,
}: GreenroomLogoProps) {
  const reducedMotion = useReducedMotion();
  const isSplash = mode === "splash" && !reducedMotion;

  const markPx = size === "lg" ? 96 : size === "sm" ? 36 : 56;
  const titleClass =
    size === "lg"
      ? "text-3xl sm:text-4xl"
      : size === "sm"
        ? "text-base"
        : "text-2xl";

  return (
    <div className="inline-flex flex-col items-center select-none">
      <div
        className={`flex items-center ${
          size === "sm" ? "gap-2.5" : "gap-3.5"
        }`}
      >
        <motion.div
          layoutId={layoutIdMark}
          style={{ width: markPx, height: markPx }}
          className="relative shrink-0"
        >
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <clipPath id={`play-wipe-${size}-${mode}`}>
                <motion.rect
                  x="46"
                  y="38"
                  height="44"
                  initial={isSplash ? { width: 0 } : { width: 38 }}
                  animate={{ width: 38 }}
                  transition={
                    isSplash
                      ? { duration: 0.45, delay: 1.2, ease: EASE_SMOOTH }
                      : { duration: 0 }
                  }
                />
              </clipPath>
            </defs>

            {/* Step 4: Faint ring pulse rippling outward once */}
            {isSplash && (
              <motion.circle
                cx="56"
                cy="60"
                r="32"
                fill="none"
                stroke="#34D27B"
                strokeWidth="2.5"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: [0.9, 1.65], opacity: [0, 0.55, 0] }}
                transition={{
                  duration: 0.85,
                  delay: 1.65,
                  ease: "easeOut",
                }}
                style={{ transformOrigin: "56px 60px" }}
              />
            )}

            {/* Step 2: Thin green lines drawing out from nodes to circle */}
            {/* Top-right node (98, 24) -> circle rim */}
            <motion.line
              x1="98"
              y1="24"
              x2="75"
              y2="43"
              stroke="#12A150"
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={isSplash ? { pathLength: 0, opacity: 0 } : { pathLength: 1, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={
                isSplash
                  ? { duration: 0.48, delay: 0.55, ease: EASE_SMOOTH }
                  : { duration: 0 }
              }
            />

            {/* Right node (108, 64) -> circle rim */}
            <motion.line
              x1="108"
              y1="64"
              x2="86"
              y2="62"
              stroke="#12A150"
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={isSplash ? { pathLength: 0, opacity: 0 } : { pathLength: 1, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={
                isSplash
                  ? { duration: 0.45, delay: 0.65, ease: EASE_SMOOTH }
                  : { duration: 0 }
              }
            />

            {/* Bottom-left node (16, 94) -> circle rim */}
            <motion.line
              x1="16"
              y1="94"
              x2="37"
              y2="78"
              stroke="#12A150"
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={isSplash ? { pathLength: 0, opacity: 0 } : { pathLength: 1, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={
                isSplash
                  ? { duration: 0.48, delay: 0.72, ease: EASE_SMOOTH }
                  : { duration: 0 }
              }
            />

            {/* Step 2: Deep green circle expanding from a point with soft elastic ease */}
            <motion.circle
              cx="56"
              cy="60"
              r="32"
              fill="#0A5C3A"
              initial={isSplash ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                isSplash
                  ? { ...SPRING_BOUNCE, delay: 0.62 }
                  : { duration: 0 }
              }
              style={{ transformOrigin: "56px 60px" }}
            />

            {/* Step 3: White play triangle wiping left-to-right inside circle */}
            <g clipPath={`url(#play-wipe-${size}-${mode})`}>
              <polygon
                points="48,44 48,76 74,60"
                fill="#FFFFFF"
              />
            </g>

            {/* Step 1 & 4: Three small mint nodes appearing one by one, drifting inward, settling with bounce */}
            {/* Top-right node */}
            <motion.circle
              cx="98"
              cy="24"
              r="6.5"
              fill="#A7F3D0"
              stroke="#12A150"
              strokeWidth="2"
              initial={
                isSplash
                  ? { opacity: 0, x: 16, y: -14, scale: 0.3 }
                  : { opacity: 1, x: 0, y: 0, scale: 1 }
              }
              animate={
                isSplash
                  ? {
                      opacity: 1,
                      x: [16, 2, -2, 0],
                      y: [-14, -2, 2, 0],
                      scale: [0.3, 1.15, 0.95, 1],
                    }
                  : { opacity: 1, x: 0, y: 0, scale: 1 }
              }
              transition={
                isSplash
                  ? { duration: 1.8, delay: 0.05, times: [0, 0.35, 0.85, 1] }
                  : { duration: 0 }
              }
            />

            {/* Right node */}
            <motion.circle
              cx="108"
              cy="64"
              r="5.5"
              fill="#A7F3D0"
              stroke="#12A150"
              strokeWidth="2"
              initial={
                isSplash
                  ? { opacity: 0, x: 18, y: 4, scale: 0.3 }
                  : { opacity: 1, x: 0, y: 0, scale: 1 }
              }
              animate={
                isSplash
                  ? {
                      opacity: 1,
                      x: [18, 3, -2, 0],
                      y: [4, 0, 1, 0],
                      scale: [0.3, 1.18, 0.94, 1],
                    }
                  : { opacity: 1, x: 0, y: 0, scale: 1 }
              }
              transition={
                isSplash
                  ? { duration: 1.75, delay: 0.22, times: [0, 0.35, 0.85, 1] }
                  : { duration: 0 }
              }
            />

            {/* Bottom-left node */}
            <motion.circle
              cx="16"
              cy="94"
              r="6"
              fill="#A7F3D0"
              stroke="#12A150"
              strokeWidth="2"
              initial={
                isSplash
                  ? { opacity: 0, x: -16, y: 14, scale: 0.3 }
                  : { opacity: 1, x: 0, y: 0, scale: 1 }
              }
              animate={
                isSplash
                  ? {
                      opacity: 1,
                      x: [-16, -2, 2, 0],
                      y: [14, 2, -2, 0],
                      scale: [0.3, 1.15, 0.94, 1],
                    }
                  : { opacity: 1, x: 0, y: 0, scale: 1 }
              }
              transition={
                isSplash
                  ? { duration: 1.75, delay: 0.38, times: [0, 0.35, 0.85, 1] }
                  : { duration: 0 }
              }
            />
          </svg>
        </motion.div>

        {showWordmark && (
          <motion.div
            layoutId={layoutIdWordmark}
            className="flex items-center gap-2"
          >
            <div
              className={`font-display font-medium tracking-tight text-[#06281B] flex ${titleClass}`}
              aria-label="Greenroom"
            >
              {WORDMARK_LETTERS.map((char, idx) => (
                <motion.span
                  key={`${char}-${idx}`}
                  initial={isSplash ? { opacity: 0, y: 10 } : { opacity: 1, y: 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    isSplash
                      ? {
                          duration: 0.24,
                          delay: 1.95 + idx * 0.04,
                          ease: EASE_SMOOTH,
                        }
                      : { duration: 0 }
                  }
                >
                  {char}
                </motion.span>
              ))}
            </div>

            <motion.span
              initial={
                isSplash
                  ? { opacity: 0, scale: 0.4 }
                  : { opacity: 1, scale: 1 }
              }
              animate={{ opacity: 1, scale: 1 }}
              transition={
                isSplash
                  ? { ...SPRING_BOUNCE, delay: 2.38 }
                  : { duration: 0 }
              }
              className={`inline-flex items-center justify-center rounded-md bg-[#12A150] text-white font-semibold tracking-wide ${
                size === "sm"
                  ? "text-[10px] px-1.5 py-0.5"
                  : size === "lg"
                    ? "text-sm px-2.5 py-0.5"
                    : "text-xs px-2 py-0.5"
              }`}
            >
              AI
            </motion.span>
          </motion.div>
        )}
      </div>

      {showTagline && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-1.5 text-sm sm:text-base text-[#0A5C3A]/85 font-medium">
          {TAGLINE_WORDS.map((word, idx) => (
            <motion.span
              key={`${word}-${idx}`}
              initial={isSplash ? { opacity: 0, y: 6 } : { opacity: 1, y: 0 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                isSplash
                  ? {
                      duration: 0.25,
                      delay: 2.68 + idx * 0.075,
                      ease: EASE_SMOOTH,
                    }
                  : { duration: 0 }
              }
            >
              {word}
            </motion.span>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrbitingNodesSpinner({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className={className}
      animate={{ rotate: 360 }}
      transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
      aria-label="Loading"
    >
      <circle cx="12" cy="4" r="2.6" fill="#A7F3D0" stroke="#FFFFFF" strokeWidth="1" />
      <circle cx="19" cy="16" r="2.6" fill="#34D27B" stroke="#FFFFFF" strokeWidth="1" />
      <circle cx="5" cy="16" r="2.6" fill="#A7F3D0" stroke="#FFFFFF" strokeWidth="1" />
    </motion.svg>
  );
}
