"use client";

interface WorkspaceNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: "economy", label: "Economy" },
  { id: "ledger", label: "Ledger" },
  { id: "activity", label: "Activity" },
  { id: "treasury", label: "Treasury" },
];

export function WorkspaceNav({ activeTab, onTabChange }: WorkspaceNavProps) {
  return (
    <div className="flex gap-1 p-1 rounded-xl bg-[oklch(1_0_0_/_0.04)]">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`
            relative px-5 py-2 rounded-lg text-sm font-medium
            transition-all duration-300 ease-out
            ${activeTab === tab.id
              ? "text-foreground bg-[oklch(1_0_0_/_0.08)] shadow-sm"
              : "text-muted-foreground/60 hover:text-muted-foreground"
            }
          `}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
