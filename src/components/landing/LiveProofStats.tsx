export function LiveProofStats() {
  const stats = [
    {
      figure: '97%–98%',
      label: 'Cache reads share',
      detail: 'Recorded in two individual 30-day developer coding audits (empirical field logs).',
    },
    {
      figure: '~0.1%',
      label: 'Prompt-trim savings',
      detail: 'Trimming 150 prompt tokens alone moves Sonnet 5.5 from $0.3421 to $0.3416 (modeled).',
    },
    {
      figure: '~55%',
      label: 'Loop-lock savings',
      detail: 'Cutting 10 exploratory turns to 4 scoped turns drops $0.3421 to $0.1535 (modeled).',
    },
    {
      figure: '0 bytes',
      label: 'Sent to any server',
      detail: 'Pure TypeScript engines + local Web Worker + URL hash (#s=) sharing only.',
    },
  ];

  return (
    <section
      aria-label="Evidence and benchmarks"
      className="mx-auto max-w-[1240px] px-5 sm:px-8 pt-10 pb-6"
    >
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 border-t border-b border-white/[0.08] py-8">
        {stats.map((item) => (
          <div key={item.label} className="space-y-1.5">
            <dt className="text-xs text-white/50">{item.label}</dt>
            <dd className="font-mono tabular-nums text-2xl sm:text-[28px] font-medium text-white tracking-tight">
              {item.figure}
            </dd>
            <p className="text-xs text-white/55 leading-relaxed">{item.detail}</p>
          </div>
        ))}
      </dl>
    </section>
  );
}
