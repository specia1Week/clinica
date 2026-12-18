export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-background" />
      <div
        className="absolute -top-[30rem] left-1/2 size-[58rem] -translate-x-1/2 rounded-full opacity-60 blur-3xl dark:opacity-100"
        style={{
          background:
            'radial-gradient(circle at center, color-mix(in oklab, var(--primary) 15%, transparent) 0%, transparent 62%)',
        }}
      />
      <div
        className="absolute inset-0 opacity-50 dark:opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black 0%, transparent 72%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 80% 60% at 50% 0%, black 0%, transparent 72%)',
        }}
      />
    </div>
  );
}
