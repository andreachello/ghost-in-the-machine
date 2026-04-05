export function LiveBadge({ isLive }: { isLive: boolean }) {
  if (!isLive) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase leading-none bg-zinc-700 text-zinc-400">
        OFFLINE
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase leading-none bg-red-600 text-white">
      <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
      LIVE
    </span>
  );
}
