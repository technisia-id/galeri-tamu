import type { CSSProperties } from "react";
import {
  Briefcase,
  Cake,
  Camera,
  Flower2,
  Gift,
  GraduationCap,
  Heart,
  Music,
  PartyPopper,
  Sparkles,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// "Foto" ilustrasi untuk demo landing: gradien + bokeh + ikon. Ringan (tanpa file
// gambar) dan konsisten di semua perangkat.

type Scene = { icon: LucideIcon; from: string; to: string };

export const SCENES = {
  pelaminan: { icon: Heart, from: "#f9c58d", to: "#e8566c" },
  bunga: { icon: Flower2, from: "#fbd3e9", to: "#d9477f" },
  kue: { icon: Cake, from: "#ffe0b5", to: "#f28b52" },
  toga: { icon: GraduationCap, from: "#b9d4ff", to: "#4f5bd5" },
  pesta: { icon: PartyPopper, from: "#fde68a", to: "#ef8a17" },
  joget: { icon: Music, from: "#e3c3ff", to: "#7b3fe4" },
  selfie: { icon: Camera, from: "#aef1e4", to: "#1f7a6d" },
  kembangapi: { icon: Sparkles, from: "#6d5ba8", to: "#1f1730" },
  geng: { icon: Users, from: "#ffd3b0", to: "#d9622b" },
  makan: { icon: UtensilsCrossed, from: "#e4f5b8", to: "#5f9e2f" },
  kantor: { icon: Briefcase, from: "#d5dde8", to: "#3f5873" },
  kado: { icon: Gift, from: "#ffc9d6", to: "#c2416b" },
} satisfies Record<string, Scene>;

export type SceneId = keyof typeof SCENES;

export const SCENE_IDS = Object.keys(SCENES) as SceneId[];

export function FauxPhoto({
  scene,
  className,
  iconClassName,
}: {
  scene: SceneId;
  className?: string;
  iconClassName?: string;
}) {
  const s = SCENES[scene];
  const Icon = s.icon;
  return (
    <div
      aria-hidden
      className={cn("relative overflow-hidden", className)}
      style={{
        backgroundImage: `radial-gradient(circle at 28% 18%, rgb(255 255 255 / 0.55), transparent 45%), linear-gradient(140deg, ${s.from}, ${s.to})`,
      }}
    >
      <span className="absolute top-[16%] left-[10%] size-[18%] rounded-full bg-white/25 blur-[1px]" />
      <span className="absolute top-[28%] right-[12%] size-[11%] rounded-full bg-white/30" />
      <span className="absolute bottom-[20%] left-[24%] size-[7%] rounded-full bg-white/35" />
      <span className="absolute right-[26%] bottom-[12%] size-[5%] rounded-full bg-white/40" />
      <Icon
        strokeWidth={1.4}
        className={cn(
          "absolute top-1/2 left-1/2 size-[44%] -translate-x-1/2 -translate-y-1/2 text-white/90 drop-shadow-[0_4px_10px_rgb(0_0_0/0.18)]",
          iconClassName,
        )}
      />
      <span className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-black/20 to-transparent" />
    </div>
  );
}

export function Polaroid({
  scene,
  caption,
  className,
  photoClassName,
  style,
}: {
  scene: SceneId;
  caption?: string;
  className?: string;
  photoClassName?: string;
  style?: CSSProperties;
}) {
  return (
    <figure
      className={cn(
        "rounded-[3px] bg-white p-[0.45em] shadow-[0_14px_30px_-12px_rgb(34_28_24/0.45)]",
        caption ? "pb-0" : "",
        className,
      )}
      style={style}
    >
      <FauxPhoto scene={scene} className={cn("aspect-square rounded-[2px]", photoClassName)} />
      {caption ? (
        <figcaption className="truncate py-[0.4em] text-center font-hand leading-none text-ink">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
