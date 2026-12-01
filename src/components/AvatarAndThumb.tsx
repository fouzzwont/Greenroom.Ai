import { Film, Play, Utensils, Zap } from "lucide-react";

const AVATAR_TONES = [
  "bg-[#0A5C3A] text-white",
  "bg-[#12A150] text-white",
  "bg-emerald-800 text-[#A7F3D0]",
  "bg-teal-700 text-white",
  "bg-[#06281B] text-[#34D27B]",
];

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function CreatorAvatar({
  name,
  size = "sm",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const parts = name.trim().split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase()
      : (name.slice(0, 2) || "CR").toUpperCase();

  const tone = AVATAR_TONES[hashString(name) % AVATAR_TONES.length];
  const dims =
    size === "lg"
      ? "w-11 h-11 text-sm"
      : size === "md"
        ? "w-8 h-8 text-xs"
        : "w-6 h-6 text-[10px]";

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-semibold shrink-0 select-none ring-1 ring-black/5 ${tone} ${dims}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function ShowThumbnail({
  channel,
  title,
  size = "sm",
}: {
  channel: string;
  title: string;
  size?: "sm" | "md";
}) {
  const Icon =
    channel === "Gobble"
      ? Utensils
      : channel === "Dice Media"
        ? Film
        : channel === "Nutshell"
          ? Zap
          : Play;

  const grad =
    channel === "Dice Media"
      ? "from-[#06281B] via-[#0A5C3A] to-[#12A150]"
      : channel === "Gobble"
        ? "from-[#0A5C3A] via-emerald-700 to-[#34D27B]"
        : channel === "Nutshell"
          ? "from-teal-900 via-[#0A5C3A] to-emerald-500"
          : "from-[#0A5C3A] via-[#12A150] to-[#34D27B]";

  const dims = size === "md" ? "w-16 h-10" : "w-10 h-7";

  return (
    <span
      title={title}
      className={`relative inline-flex items-center justify-center rounded-md bg-gradient-to-br ${grad} text-white shrink-0 overflow-hidden shadow-xs ${dims}`}
      aria-hidden="true"
    >
      <Icon className={size === "md" ? "w-4 h-4" : "w-3 h-3"} />
    </span>
  );
}
