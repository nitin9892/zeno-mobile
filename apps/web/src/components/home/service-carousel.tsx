import Link from "next/link";
import {
  ArrowRight,
  BatteryCharging,
  Camera,
  Clock,
  Droplets,
  Smartphone,
  Volume2,
  Zap,
} from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";

export interface RepairServiceCardItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  estimated_turnaround_hours: number;
  starting_price_paise: number;
}

const CARD_THEMES = [
  {
    bg: "from-[#1d224f] via-[#171c3d] to-[#11152c]",
    eyebrow: "MOST BOOKED",
    badgeClass: "bg-[#f97316]/25 text-[#fed7aa] border-[#f97316]/40",
    icon: Smartphone,
  },
  {
    bg: "from-[#0e3f35] via-[#0b312a] to-[#08241f]",
    eyebrow: "FAST SWAP",
    badgeClass: "bg-emerald-400/20 text-emerald-200 border-emerald-400/35",
    icon: BatteryCharging,
  },
  {
    bg: "from-[#1a2844] via-[#142038] to-[#0e1628]",
    eyebrow: "POWER CARE",
    badgeClass: "bg-[#c9a96e]/20 text-[#f3dfb4] border-[#c9a96e]/40",
    icon: Zap,
  },
  {
    bg: "from-[#4d2817] via-[#3c1f12] to-[#2b150c]",
    eyebrow: "PRIORITY LAB",
    badgeClass: "bg-[#f97316]/25 text-[#fed7aa] border-[#f97316]/45",
    icon: Droplets,
  },
  {
    bg: "from-[#173642] via-[#122a34] to-[#0d1f26]",
    eyebrow: "OPTICS GRADE",
    badgeClass: "bg-sky-400/20 text-sky-200 border-sky-400/35",
    icon: Camera,
  },
  {
    bg: "from-[#2d2136] via-[#231a2b] to-[#18121f]",
    eyebrow: "AUDIO LAB",
    badgeClass: "bg-[#c9a96e]/20 text-[#f3dfb4] border-[#c9a96e]/40",
    icon: Volume2,
  },
] as const;

export function ServiceCarousel({
  issues,
  warrantyDays,
}: {
  issues: RepairServiceCardItem[];
  warrantyDays: number;
}) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
      {issues.map((issue, idx) => {
        const theme = CARD_THEMES[idx % CARD_THEMES.length]!;
        const Icon = theme.icon;

        return (
          <Link
            key={issue.id}
            href={`/repair?issue=${encodeURIComponent(issue.slug)}`}
            className={`group relative flex w-[286px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${theme.bg} p-6 text-[#f4f0e8] shadow-[0_14px_34px_-18px_rgba(21,23,27,0.55)] transition-transform duration-200 hover:-translate-y-1 sm:w-auto`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-[#f97316]/15 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
            />

            <div>
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${theme.badgeClass}`}
                >
                  {theme.eyebrow}
                </span>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#f4f0e8]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <h3 className="mt-4 text-lg font-semibold leading-snug tracking-tight text-white">
                {issue.title}
              </h3>

              {issue.description ? (
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/75">
                  {issue.description}
                </p>
              ) : null}
            </div>

            <div className="mt-6 flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-white/65">Starts at</p>
                <p className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
                  {formatInrFromPaise(issue.starting_price_paise)}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#f3dfb4]">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Est. {issue.estimated_turnaround_hours}h · {warrantyDays}d warranty
                </p>
              </div>

              <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#15171b] transition-colors group-hover:bg-[#f97316] group-hover:text-white">
                Book
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
