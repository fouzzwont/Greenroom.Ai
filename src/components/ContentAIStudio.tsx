import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bookmark,
  BookmarkCheck,
  Calendar,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { dealtCardVariants, EASE_SMOOTH } from "../motion/variants";
import { generateContentStudioPackage } from "../services/aiService";
import type { ContentIdea, ContentStudioPackage } from "../types";
import { AITrustLayer } from "./AITrustLayer";
import { GreenSkeleton } from "./GreenSkeleton";
import { MagneticButton } from "./MagneticButton";
import { TiltCard } from "./TiltCard";

interface ContentAIStudioProps {
  currentPackage: ContentStudioPackage | null;
  savedIdeas: ContentIdea[];
  discardedIdeaIds: string[];
  onSetPackage: (pkg: ContentStudioPackage) => void;
  onSaveIdea: (idea: ContentIdea) => void;
  onDiscardIdea: (ideaId: string) => void;
  onRemoveSavedIdea: (ideaId: string) => void;
}

const TREND_PRESETS = [
  "Work-from-office vs hybrid commute drama in Bengaluru",
  "Gen-Z first salary & Mumbai rent reality",
  "Late-night cricket match snacking rituals",
  "AI dating profile red flags in 2026",
];

const CHANNEL_OPTIONS = [
  "FilterCopy (Sketch Comedy & Relatable Shorts)",
  "Dice Media (Long-form Web Series & Drama)",
  "Gobble (Culinary & Lifestyle)",
  "Nutshell (Tech, Pop Culture & Explainers)",
];

export function ContentAIStudio({
  currentPackage,
  savedIdeas,
  discardedIdeaIds,
  onSetPackage,
  onSaveIdea,
  onDiscardIdea,
  onRemoveSavedIdea,
}: ContentAIStudioProps) {
  const reducedMotion = useReducedMotion();
  const [topic, setTopic] = useState("");
  const [channelFocus, setChannelFocus] = useState(CHANNEL_OPTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"generator" | "saved">("generator");

  const savedIds = new Set(savedIdeas.map((i) => i.id));
  const discardedSet = new Set(discardedIdeaIds);

  const handleGenerate = async (presetTopic?: string) => {
    const queryTopic = (presetTopic ?? topic).trim();
    if (!queryTopic || loading) return;

    if (presetTopic) setTopic(presetTopic);
    setError(null);
    setLoading(true);
    setViewMode("generator");

    try {
      const pkg = await generateContentStudioPackage(queryTopic, channelFocus);
      onSetPackage(pkg);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to generate content studio package."
      );
    } finally {
      setLoading(false);
    }
  };

  const visibleIdeas = currentPackage
    ? currentPackage.ideas.filter((idea) => !discardedSet.has(idea.id))
    : [];

  return (
    <div className="space-y-6">
      {/* Input & Saved Switcher */}
      <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Content AI Studio
            </h2>
            <p className="text-sm text-[#3C5F4F] dark:text-[#86BFA3] mt-0.5">
              Turn an audience trend into a research brief, 5 concepts, 3 title/thumbnail hooks, and a cross-platform release plan.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/10 dark:border-[#34D27B]/20 rounded-lg w-fit shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("generator")}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === "generator"
                  ? "bg-[#12A150] text-white shadow-sm"
                  : "text-[#0A5C3A] dark:text-[#A7F3D0] hover:text-[#06281B] dark:hover:text-[#ECFDF5]"
              }`}
            >
              Brief Generator
            </button>
            <button
              type="button"
              onClick={() => setViewMode("saved")}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === "saved"
                  ? "bg-[#12A150] text-white shadow-sm"
                  : "text-[#0A5C3A] dark:text-[#A7F3D0] hover:text-[#06281B] dark:hover:text-[#ECFDF5]"
              }`}
            >
              Saved Ideas ({savedIdeas.length})
            </button>
          </div>
        </div>

        {viewMode === "generator" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleGenerate();
            }}
            className="space-y-3 pt-2 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-7">
                <label className="block text-xs font-medium text-[#0A5C3A] dark:text-[#A7F3D0] mb-1">
                  Topic or Cultural Trend
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Monsoon office commute & chai breaks in Mumbai"
                  className="w-full px-3.5 py-2 text-sm border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 rounded-lg bg-white dark:bg-[#061810] text-[#06281B] dark:text-[#ECFDF5] placeholder:text-[#3C5F4F]/60 dark:placeholder:text-[#86BFA3]/60 focus:outline-none focus:ring-2 focus:ring-[#34D27B]"
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-xs font-medium text-[#0A5C3A] dark:text-[#A7F3D0] mb-1">
                  Channel Brand
                </label>
                <select
                  value={channelFocus}
                  onChange={(e) => setChannelFocus(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 rounded-lg bg-white dark:bg-[#061810] text-[#06281B] dark:text-[#ECFDF5] focus:outline-none focus:ring-2 focus:ring-[#34D27B]"
                >
                  {CHANNEL_OPTIONS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 flex items-end">
                <MagneticButton
                  type="submit"
                  loading={loading}
                  disabled={!topic.trim()}
                  className="w-full"
                >
                  <Sparkles className="w-4 h-4" />
                  Generate
                </MagneticButton>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                Quick trends:
              </span>
              {TREND_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleGenerate(preset)}
                  disabled={loading}
                  className="text-xs px-2.5 py-1 rounded-md bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 text-[#06281B] dark:text-[#ECFDF5] hover:border-[#12A150] hover:text-[#0A5C3A] dark:hover:text-[#A7F3D0] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {preset}
                </button>
              ))}
            </div>
          </form>
        )}

        {error && (
          <div className="p-3 rounded-lg border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-800 dark:text-red-200">
            {error}
          </div>
        )}
      </section>

      {viewMode === "saved" ? (
        <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
            Saved Producer Slate ({savedIdeas.length})
          </h3>
          {savedIdeas.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AnimatePresence>
                {savedIdeas.map((idea, idx) => (
                  <motion.div
                    key={idea.id}
                    custom={idx}
                    variants={reducedMotion ? undefined : dealtCardVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <TiltCard className="h-full rounded-xl border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 bg-[#F4FBF7]/60 dark:bg-[#0D2D1F] p-4 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <div className="font-semibold text-sm text-[#06281B] dark:text-[#ECFDF5]">
                          {idea.title}
                        </div>
                        <div className="text-xs text-[#0A5C3A] dark:text-[#A7F3D0] font-medium">
                          {idea.format} · {idea.runtime} · Topic: {idea.topic}
                        </div>
                        <p className="text-sm text-[#3C5F4F] dark:text-[#86BFA3]">
                          {idea.hook}
                        </p>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onRemoveSavedIdea(idea.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 bg-white dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </TiltCard>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="py-10 text-center space-y-3">
              <div className="text-sm text-[#3C5F4F] dark:text-[#86BFA3]">
                No ideas saved yet. Generate a creative package and save concepts you want to greenlight.
              </div>
              <button
                type="button"
                onClick={() => handleGenerate(TREND_PRESETS[0])}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#12A150] hover:bg-[#0A5C3A] text-white text-xs font-medium cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generate sample trend package
              </button>
            </div>
          )}
        </section>
      ) : loading ? (
        <GreenSkeleton variant="studio" rows={5} />
      ) : currentPackage ? (
        <div className="space-y-6">
          {/* Research Brief with AI Trust Layer */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EASE_SMOOTH }}
            className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                Research Brief · {currentPackage.topic}
              </h3>
              <span className="text-xs font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                Generated {currentPackage.generatedAt}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  Audience Insight
                </div>
                <p className="text-sm text-[#3C5F4F] dark:text-[#86BFA3] leading-relaxed">
                  {currentPackage.researchBrief.audienceInsight}
                </p>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  Cultural Hook
                </div>
                <p className="text-sm text-[#3C5F4F] dark:text-[#86BFA3] leading-relaxed">
                  {currentPackage.researchBrief.culturalHook}
                </p>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  Brand Integration Opportunity
                </div>
                <p className="text-sm text-[#3C5F4F] dark:text-[#86BFA3] leading-relaxed">
                  {currentPackage.researchBrief.brandIntegrationFit}
                </p>
              </div>
            </div>

            <AITrustLayer
              confidence="High"
              sources={[channelFocus.split(" (")[0], "Creative-all Format Playbook"]}
              whyText={`Synthesized for ${channelFocus} using historical retention benchmarks and brand-integration pacing rules.`}
            />
          </motion.section>

          {/* 5 Content Ideas Dealt Like Cards from a Deck */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                Dealt Content Concepts ({visibleIdeas.length})
              </h3>
              <span className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                Hover cards for 3D tilt · Save keepers or discard
              </span>
            </div>

            {visibleIdeas.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <AnimatePresence>
                  {visibleIdeas.map((idea, idx) => {
                    const isSaved = savedIds.has(idea.id);
                    return (
                      <motion.div
                        key={idea.id}
                        custom={idx}
                        variants={reducedMotion ? undefined : dealtCardVariants}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                      >
                        <TiltCard className="h-full bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-4 flex flex-col justify-between gap-4">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-mono text-[#12A150] dark:text-[#34D27B] font-semibold tabular-nums">
                                0{idx + 1} · {idea.format}
                              </span>
                              <span className="font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                                {idea.runtime}
                              </span>
                            </div>
                            <h4 className="font-semibold text-sm text-[#06281B] dark:text-[#ECFDF5]">
                              {idea.title}
                            </h4>
                            <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] leading-relaxed">
                              {idea.hook}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 pt-2 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15">
                            <MagneticButton
                              onClick={() => onSaveIdea(idea)}
                              disabled={isSaved}
                              variant={isSaved ? "secondary" : "primary"}
                              className="flex-1 text-xs py-1.5 px-3"
                            >
                              {isSaved ? (
                                <>
                                  <BookmarkCheck className="w-3.5 h-3.5 text-[#12A150]" />
                                  Saved
                                </>
                              ) : (
                                <>
                                  <Bookmark className="w-3.5 h-3.5" />
                                  Save Idea
                                </>
                              )}
                            </MagneticButton>
                            {!isSaved && (
                              <button
                                type="button"
                                onClick={() => onDiscardIdea(idea.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3] bg-white dark:bg-[#0D2D1F] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 hover:bg-[#F4FBF7] dark:hover:bg-[#123A28] rounded-lg transition-colors cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Discard
                              </button>
                            )}
                          </div>
                        </TiltCard>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            ) : (
              <div className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl py-8 text-center text-sm text-[#3C5F4F] dark:text-[#86BFA3]">
                All generated ideas in this batch were discarded. Enter a new topic above to deal fresh concepts.
              </div>
            )}
          </section>

          {/* 3 Title/Thumbnail Options + Distribution Plan */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                Title & Thumbnail Options (3)
              </h3>
              <div className="divide-y divide-[#0A5C3A]/10 dark:divide-[#34D27B]/15 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15">
                {currentPackage.titleThumbnails.map((opt, idx) => (
                  <div key={idx} className="py-3.5 space-y-1">
                    <div className="font-semibold text-sm text-[#06281B] dark:text-[#ECFDF5]">
                      {opt.title}
                    </div>
                    <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                      <span className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                        Visual:
                      </span>{" "}
                      {opt.thumbnailConcept}
                    </div>
                    <div className="text-xs font-medium text-[#12A150] dark:text-[#34D27B]">
                      CTR Angle: {opt.ctrAngle}
                    </div>
                  </div>
                ))}
              </div>
            </TiltCard>

            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                Platform Distribution Plan
              </h3>
              <div className="divide-y divide-[#0A5C3A]/10 dark:divide-[#34D27B]/15 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15">
                {currentPackage.distributionPlan.map((slot, idx) => (
                  <div key={idx} className="py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#06281B] dark:text-[#ECFDF5]">
                        {slot.platform}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-[#12A150] dark:text-[#34D27B] font-medium tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {slot.timing}
                      </span>
                    </div>
                    <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                      {slot.cadenceNote}
                    </p>
                  </div>
                ))}
              </div>
            </TiltCard>
          </div>
        </div>
      ) : (
        <div className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-12 text-center space-y-3">
          <div className="text-sm font-semibold text-[#06281B] dark:text-[#ECFDF5]">
            Enter a topic or launch a sample trend package to deal 5 concepts.
          </div>
          <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
            Includes a research brief, 5 dealt concepts, 3 title/thumbnail hooks, and platform timing.
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => handleGenerate(TREND_PRESETS[0])}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#12A150] hover:bg-[#0A5C3A] text-white text-xs font-medium cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Load sample trend package
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
