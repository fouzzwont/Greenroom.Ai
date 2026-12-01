import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { GreenroomLogo } from "./GreenroomLogo";

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const reducedMotion = useReducedMotion();
  const [showSkip, setShowSkip] = useState(false);

  useEffect(() => {
    const skipTimer = window.setTimeout(
      () => setShowSkip(true),
      reducedMotion ? 200 : 1000
    );
    const doneTimer = window.setTimeout(
      onComplete,
      reducedMotion ? 1100 : 4050
    );

    return () => {
      window.clearTimeout(skipTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete, reducedMotion]);

  return (
    <motion.div
      initial={{ opacity: reducedMotion ? 0 : 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      className="fixed inset-0 z-40 flex flex-col items-center justify-center px-6"
    >
      <div className="flex flex-col items-center justify-center">
        <GreenroomLogo
          mode="splash"
          size="lg"
          showWordmark
          showTagline
          layoutIdMark="greenroom-logo-mark"
          layoutIdWordmark="greenroom-logo-wordmark"
        />
      </div>

      {showSkip && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onComplete}
          className="fixed bottom-10 text-xs font-medium text-[#0A5C3A]/75 hover:text-[#0A5C3A] underline underline-offset-4 px-3 py-1.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D27B] cursor-pointer"
        >
          Skip intro
        </motion.button>
      )}
    </motion.div>
  );
}
