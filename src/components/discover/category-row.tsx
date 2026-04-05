import type { AgentChannel } from "@/types/channel";

type StatusFilter = "all" | "alive" | "working" | "idle" | "critical" | "dead";

const FILTERS: { key: StatusFilter; label: string; color: string }[] = [
  { key: "all", label: "All", color: "oklch(0.7 0 0)" },
  { key: "alive", label: "Alive", color: "oklch(0.7 0.18 150)" },
  { key: "working", label: "Working", color: "oklch(0.7 0.15 270)" },
  { key: "idle", label: "Idle", color: "oklch(0.7 0.15 80)" },
  { key: "critical", label: "Critical", color: "oklch(0.7 0.2 30)" },
  { key: "dead", label: "Dead", color: "oklch(0.4 0 0)" },
];

export type { StatusFilter };

export function CategoryRow({
  selected,
  onSelect,
  channels,
}: {
  selected: StatusFilter;
  onSelect: (filter: StatusFilter) => void;
  channels: AgentChannel[];
}) {
  return (
    <section className="px-6 py-4">
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide" style={{ scrollSnapType: "x mandatory" }}>
        {FILTERS.map(({ key, label, color }) => {
          const count = key === "all"
            ? channels.length
            : channels.filter((c) => c.status === key).length;

          if (key !== "all" && count === 0) return null;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                selected === key
                  ? "bg-[oklch(1_0_0_/_0.12)] text-foreground"
                  : "bg-[oklch(1_0_0_/_0.04)] text-muted-foreground hover:bg-[oklch(1_0_0_/_0.08)]"
              }`}
              style={{
                scrollSnapAlign: "start",
                borderLeft: selected === key ? `2px solid ${color}` : undefined,
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: color }}
              />
              {label}
              <span className="text-[10px] text-muted-foreground/50">{count}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
