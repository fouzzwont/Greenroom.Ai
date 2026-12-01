import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  authGuestChip,
  authSignInContainer,
  authSignInField,
  authSignUpContainer,
  authSignUpField,
  shakeVariants,
  SPRING_SNAPPY,
} from "../motion/variants";
import type { UserRole } from "../types";
import { GreenroomLogo } from "./GreenroomLogo";
import { MagneticButton } from "./MagneticButton";

interface AuthPageProps {
  onAuthenticated: (role: UserRole, displayName: string) => void;
  onBackgroundPulse: () => void;
}

type AuthTab = "signin" | "signup" | "guest";

const GUEST_ROLES: Array<{ label: string; role: UserRole }> = [
  { label: "Finance Manager", role: "Finance Manager" },
  { label: "Sales Lead", role: "Sales / Deals Lead" },
  { label: "Creative Producer", role: "Creative Producer" },
  { label: "Talent Manager", role: "Talent Manager" },
  { label: "Admin", role: "Admin" },
];

interface FloatingInputProps {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (val: string) => void;
  valid: boolean;
  error?: string;
}

function FloatingInput({
  id,
  label,
  type = "text",
  value,
  onChange,
  valid,
  error,
}: FloatingInputProps) {
  const [focused, setFocused] = useState(false);
  const raised = focused || value.length > 0;

  return (
    <motion.div
      variants={shakeVariants}
      animate={error ? "shake" : "idle"}
      className="relative"
    >
      <div
        className={`relative rounded-xl border bg-white transition-all ${
          error
            ? "border-red-500 ring-2 ring-red-200"
            : focused
              ? "border-[#12A150] ring-3 ring-[#34D27B]/30"
              : "border-[#0A5C3A]/20 hover:border-[#0A5C3A]/35"
        }`}
      >
        <label
          htmlFor={id}
          className={`pointer-events-none absolute left-3.5 transition-all duration-150 ${
            raised
              ? "top-1.5 text-[11px] font-medium text-[#0A5C3A]"
              : "top-1/2 -translate-y-1/2 text-sm text-[#3C5F4F]"
          }`}
        >
          {label}
        </label>

        <input
          id={id}
          type={type}
          value={value}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent px-3.5 pt-5 pb-2 pr-10 text-sm text-[#06281B] focus:outline-none rounded-xl"
        />

        {/* Animated Checkmark when field is valid */}
        <AnimatePresence>
          {valid && (
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={SPRING_SNAPPY}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#12A150]"
              aria-hidden="true"
            >
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none">
                <motion.path
                  d="M4.5 10.5L8.2 14.2L15.5 6.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.25 }}
                />
              </svg>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </motion.div>
  );
}

export function AuthPage({
  onAuthenticated,
  onBackgroundPulse,
}: AuthPageProps) {
  const reducedMotion = useReducedMotion();
  const [tab, setTab] = useState<AuthTab>("signin");

  // Sign in state
  const [email, setEmail] = useState("priya.nair@pocketaces.in");
  const [password, setPassword] = useState("greenroom2026");

  // Sign up state
  const [fullName, setFullName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupRole, setSignupRole] = useState<UserRole>("Creative Producer");
  const [signupPassword, setSignupPassword] = useState("");

  // Guest state
  const [guestRole, setGuestRole] = useState<UserRole | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [curtainPhase, setCurtainPhase] = useState(false);

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setErrors({});
    onBackgroundPulse();
  };

  const triggerSuccessCurtain = (role: UserRole, displayName: string) => {
    setLoading(false);
    setCurtainPhase(true);
    window.setTimeout(
      () => onAuthenticated(role, displayName),
      reducedMotion ? 220 : 720
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (tab === "signin") {
      if (!email.includes("@")) nextErrors.email = "Enter a valid studio email.";
      if (password.length < 6)
        nextErrors.password = "Password must be at least 6 characters.";
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }
      setErrors({});
      setLoading(true);
      window.setTimeout(
        () => triggerSuccessCurtain("Finance Manager", email.split("@")[0]),
        650
      );
      return;
    }

    if (tab === "signup") {
      if (fullName.trim().length < 2)
        nextErrors.fullName = "Enter your full name.";
      if (!signupEmail.includes("@"))
        nextErrors.signupEmail = "Enter a valid studio email.";
      if (signupPassword.length < 6)
        nextErrors.signupPassword = "Minimum 6 characters required.";
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }
      setErrors({});
      setLoading(true);
      window.setTimeout(
        () => triggerSuccessCurtain(signupRole, fullName.trim()),
        680
      );
      return;
    }

    if (tab === "guest") {
      if (!guestRole) {
        setErrors({ guestRole: "Select a studio role before entering." });
        return;
      }
      setErrors({});
      setLoading(true);
      window.setTimeout(
        () => triggerSuccessCurtain(guestRole, `Guest (${guestRole})`),
        580
      );
    }
  };

  return (
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-10">
      {/* Curtain transition overlay expanding from logo green circle */}
      <AnimatePresence>
        {curtainPhase && (
          <motion.div
            initial={{ clipPath: "circle(24px at 50% 24%)" }}
            animate={{ clipPath: "circle(160% at 50% 24%)" }}
            transition={{ duration: reducedMotion ? 0.2 : 0.68, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 bg-[#0A5C3A] flex items-center justify-center"
            aria-hidden="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.12 }}
              className="text-white font-display text-lg font-medium tracking-tight"
            >
              Entering Greenroom...
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shared-element Logo continuing smoothly from Splash */}
      <motion.div
        animate={curtainPhase ? { scale: 0.9, opacity: 0 } : { scale: 1, opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="mb-6"
      >
        <GreenroomLogo
          mode="settled"
          size="md"
          showWordmark
          layoutIdMark="greenroom-logo-mark"
          layoutIdWordmark="greenroom-logo-wordmark"
        />
      </motion.div>

      {/* Centered Auth Card with smooth morph between regular & compact Guest mode */}
      <motion.div
        layout
        animate={
          curtainPhase
            ? { scale: 0.92, opacity: 0, y: 12 }
            : { scale: 1, opacity: 1, y: 0 }
        }
        transition={SPRING_SNAPPY}
        className={`w-full bg-white/95 backdrop-blur-sm border border-[#0A5C3A]/15 rounded-2xl shadow-xl shadow-[#0A5C3A]/8 p-6 ${
          tab === "guest" ? "max-w-sm" : "max-w-md"
        }`}
      >
        {/* Segmented Control with Spring Sliding Pill */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="relative grid grid-cols-3 p-1 rounded-xl bg-[#F4FBF7] border border-[#0A5C3A]/10 mb-6"
        >
          {(
            [
              { id: "signin", label: "Sign in" },
              { id: "signup", label: "Sign up" },
              { id: "guest", label: "Guest" },
            ] as Array<{ id: AuthTab; label: string }>
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`relative z-10 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  active ? "text-white" : "text-[#0A5C3A] hover:text-[#06281B]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="auth-tab-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg bg-[#12A150] -z-10"
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <AnimatePresence mode="wait">
            {tab === "signin" && (
              <motion.div
                key="signin"
                variants={reducedMotion ? undefined : authSignInContainer}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-4"
              >
                <motion.div variants={reducedMotion ? undefined : authSignInField}>
                  <FloatingInput
                    id="signin-email"
                    label="Studio Email"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    valid={email.includes("@") && email.includes(".")}
                    error={errors.email}
                  />
                </motion.div>

                <motion.div variants={reducedMotion ? undefined : authSignInField}>
                  <FloatingInput
                    id="signin-password"
                    label="Password"
                    type="password"
                    value={password}
                    onChange={setPassword}
                    valid={password.length >= 6}
                    error={errors.password}
                  />
                </motion.div>

                <motion.div
                  variants={reducedMotion ? undefined : authSignInField}
                  className="pt-1"
                >
                  <MagneticButton
                    type="submit"
                    loading={loading}
                    className="w-full py-2.5"
                  >
                    Sign in to Greenroom
                  </MagneticButton>
                </motion.div>
              </motion.div>
            )}

            {tab === "signup" && (
              <motion.div
                key="signup"
                variants={reducedMotion ? undefined : authSignUpContainer}
                initial="initial"
                animate="animate"
                exit="exit"
                style={{ perspective: 800 }}
                className="space-y-3.5"
              >
                <motion.div variants={reducedMotion ? undefined : authSignUpField}>
                  <FloatingInput
                    id="signup-name"
                    label="Full Name"
                    value={fullName}
                    onChange={setFullName}
                    valid={fullName.trim().length >= 2}
                    error={errors.fullName}
                  />
                </motion.div>

                <motion.div variants={reducedMotion ? undefined : authSignUpField}>
                  <FloatingInput
                    id="signup-email"
                    label="Work Email"
                    type="email"
                    value={signupEmail}
                    onChange={setSignupEmail}
                    valid={signupEmail.includes("@") && signupEmail.includes(".")}
                    error={errors.signupEmail}
                  />
                </motion.div>

                <motion.div variants={reducedMotion ? undefined : authSignUpField}>
                  <div className="rounded-xl border border-[#0A5C3A]/20 bg-white px-3.5 py-2 focus-within:border-[#12A150] focus-within:ring-3 focus-within:ring-[#34D27B]/30">
                    <label
                      htmlFor="signup-role"
                      className="block text-[11px] font-medium text-[#0A5C3A]"
                    >
                      Team Role
                    </label>
                    <select
                      id="signup-role"
                      value={signupRole}
                      onChange={(e) => setSignupRole(e.target.value as UserRole)}
                      className="w-full bg-transparent text-sm text-[#06281B] focus:outline-none pt-0.5"
                    >
                      {GUEST_ROLES.map((r) => (
                        <option key={r.role} value={r.role}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </motion.div>

                <motion.div variants={reducedMotion ? undefined : authSignUpField}>
                  <FloatingInput
                    id="signup-password"
                    label="Create Password"
                    type="password"
                    value={signupPassword}
                    onChange={setSignupPassword}
                    valid={signupPassword.length >= 6}
                    error={errors.signupPassword}
                  />
                </motion.div>

                <motion.div
                  variants={reducedMotion ? undefined : authSignUpField}
                  className="pt-1"
                >
                  <MagneticButton
                    type="submit"
                    loading={loading}
                    className="w-full py-2.5"
                  >
                    Create Studio Account
                  </MagneticButton>
                </motion.div>
              </motion.div>
            )}

            {tab === "guest" && (
              <motion.div
                key="guest"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                <div>
                  <div className="text-xs font-semibold text-[#0A5C3A] mb-2.5">
                    Pick a studio role to preview permissions
                  </div>

                  <motion.div
                    variants={shakeVariants}
                    animate={errors.guestRole ? "shake" : "idle"}
                    className="flex flex-wrap gap-2"
                  >
                    {GUEST_ROLES.map((item, idx) => {
                      const selected = guestRole === item.role;
                      return (
                        <motion.button
                          key={item.role}
                          type="button"
                          custom={idx}
                          variants={reducedMotion ? undefined : authGuestChip}
                          initial="initial"
                          animate="animate"
                          whileHover={reducedMotion ? undefined : { scale: 1.04 }}
                          whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                          onClick={() => {
                            setGuestRole(item.role);
                            setErrors({});
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                            selected
                              ? "bg-[#0A5C3A] text-white border-[#0A5C3A]"
                              : "bg-[#F4FBF7] text-[#0A5C3A] border-[#0A5C3A]/20 hover:bg-[#A7F3D0]/50"
                          }`}
                        >
                          {item.label}
                        </motion.button>
                      );
                    })}
                  </motion.div>
                  {errors.guestRole && (
                    <p className="mt-2 text-xs text-red-600">{errors.guestRole}</p>
                  )}
                </div>

                <MagneticButton
                  type="submit"
                  loading={loading}
                  className="w-full py-2.5"
                >
                  Enter as guest
                </MagneticButton>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </motion.div>

      <p className="mt-5 text-xs text-[#3C5F4F]">
        Where everything gets ready before it goes live.
      </p>
    </div>
  );
}
