import type { Variants } from "motion/react";
import type { ModuleId } from "../types";

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_BOUNCE = {
  type: "spring" as const,
  stiffness: 340,
  damping: 18,
  mass: 0.75,
};

export const EASE_SMOOTH = [0.16, 1, 0.3, 1] as const;

// Auth tab transitions (3 distinct transitions)
export const authSignInContainer: Variants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
  exit: { opacity: 0, x: -18, transition: { duration: 0.16 } },
};

export const authSignInField: Variants = {
  initial: { opacity: 0, x: -24 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.28, ease: EASE_SMOOTH },
  },
};

export const authSignUpContainer: Variants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { staggerChildren: 0.065 },
  },
  exit: { opacity: 0, y: -12, transition: { duration: 0.16 } },
};

export const authSignUpField: Variants = {
  initial: { opacity: 0, y: 22, rotateX: 20 },
  animate: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    transition: { duration: 0.32, ease: EASE_SMOOTH },
  },
};

export const authGuestChip: Variants = {
  initial: { opacity: 0, scale: 0.72 },
  animate: (i: number) => ({
    opacity: 1,
    scale: 1,
    transition: { ...SPRING_BOUNCE, delay: i * 0.045 },
  }),
};

// Error shake animation
export const shakeVariants: Variants = {
  idle: { x: 0 },
  shake: {
    x: [0, -8, 8, -6, 6, -3, 3, 0],
    transition: { duration: 0.42 },
  },
};

// Per-page route transitions inside the app
export function getModulePageVariants(
  moduleId: ModuleId,
  reducedMotion: boolean
): Variants {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.2 } },
      exit: { opacity: 0, transition: { duration: 0.15 } },
    };
  }

  switch (moduleId) {
    case "home":
      return {
        initial: { opacity: 0, y: 14, scale: 0.99 },
        animate: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.3, ease: EASE_SMOOTH },
        },
        exit: { opacity: 0, y: -10, transition: { duration: 0.16 } },
      };

    case "data-health":
      return {
        initial: { opacity: 0, x: -24 },
        animate: {
          opacity: 1,
          x: 0,
          transition: { duration: 0.32, ease: EASE_SMOOTH },
        },
        exit: { opacity: 0, x: 16, transition: { duration: 0.18 } },
      };

    case "knowledge-assistant":
      // Radial spotlight reveal emanating from chat input area
      return {
        initial: {
          opacity: 0,
          clipPath: "circle(8% at 35% 88%)",
          scale: 0.985,
        },
        animate: {
          opacity: 1,
          clipPath: "circle(150% at 35% 88%)",
          scale: 1,
          transition: { duration: 0.5, ease: EASE_SMOOTH },
        },
        exit: {
          opacity: 0,
          clipPath: "circle(12% at 35% 88%)",
          transition: { duration: 0.22 },
        },
      };

    case "auto-reports":
      return {
        initial: { opacity: 0, y: 20, scale: 0.985 },
        animate: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.35, ease: EASE_SMOOTH },
        },
        exit: { opacity: 0, y: -12, transition: { duration: 0.18 } },
      };

    case "workflow-automation":
      return {
        initial: { opacity: 0, x: 28, scale: 0.985 },
        animate: {
          opacity: 1,
          x: 0,
          scale: 1,
          transition: { duration: 0.32, ease: EASE_SMOOTH },
        },
        exit: { opacity: 0, x: -20, transition: { duration: 0.18 } },
      };

    case "content-studio":
      return {
        initial: { opacity: 0, y: 24, rotate: -1 },
        animate: {
          opacity: 1,
          y: 0,
          rotate: 0,
          transition: { ...SPRING_SNAPPY },
        },
        exit: { opacity: 0, y: 16, transition: { duration: 0.18 } },
      };

    case "metrics":
      return {
        initial: { opacity: 0, rotateX: -12, y: 14 },
        animate: {
          opacity: 1,
          rotateX: 0,
          y: 0,
          transition: { duration: 0.36, ease: EASE_SMOOTH },
        },
        exit: { opacity: 0, rotateX: 8, transition: { duration: 0.18 } },
      };
  }
}

// Content AI Studio dealt-deck card variants
export const dealtCardVariants: Variants = {
  initial: (i: number) => ({
    opacity: 0,
    x: -40 - i * 10,
    y: 26,
    rotate: -6 + i * 2.4,
    scale: 0.9,
  }),
  animate: (i: number) => ({
    opacity: 1,
    x: 0,
    y: 0,
    rotate: 0,
    scale: 1,
    transition: {
      ...SPRING_SNAPPY,
      delay: i * 0.08,
    },
  }),
  exit: {
    opacity: 0,
    x: 40,
    scale: 0.92,
    transition: { duration: 0.2 },
  },
};

// Metrics tile flip-counter reveal
export const metricTileVariants: Variants = {
  initial: { opacity: 0, rotateX: -35, y: 14 },
  animate: (i: number) => ({
    opacity: 1,
    rotateX: 0,
    y: 0,
    transition: {
      duration: 0.42,
      delay: i * 0.07,
      ease: EASE_SMOOTH,
    },
  }),
};

// Toast spring slide-in
export const toastVariants: Variants = {
  initial: { opacity: 0, x: 56, scale: 0.94 },
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: SPRING_SNAPPY,
  },
  exit: {
    opacity: 0,
    x: 48,
    scale: 0.94,
    transition: { duration: 0.18 },
  },
};
