export function Hero() {
  return (
    <section className="relative pt-10 pb-8 sm:pt-12 sm:pb-10 overflow-hidden">
      {/* Subtle monochrome architectural wave grid echoing FluidVoice cadence */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[300px] hero-wave-grid opacity-55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[-60px] mx-auto h-[280px] max-w-[780px] rounded-full bg-slate-300/[0.05] blur-[90px]"
      />

      <div className="relative mx-auto max-w-[1120px] px-5 sm:px-8 text-center">
        <p className="text-xs text-white/50 mb-3.5">
          Open-source · MIT License · 100% browser memory
        </p>

        <h1 className="font-display font-medium tracking-[-0.03em] leading-[1.08] text-[clamp(2rem,3.9vw,3.65rem)]">
          <span className="block text-white">Not another prompt shortener.</span>
          <span className="block text-white/45 mt-0.5">Lock the loop, keep the cache.</span>
        </h1>

        <p className="mt-4 mx-auto max-w-[660px] text-sm sm:text-[15px] text-white/65 leading-relaxed">
          Audit IDE rules and MCP Turn-1 token bloat, strip exploratory prompt folklore,
          minify JSON and Arabic NFD payloads losslessly, and model quadratic KV-cache
          costs across late-2026 and Jan 2027 pricing tiers.
        </p>
      </div>
    </section>
  );
}
