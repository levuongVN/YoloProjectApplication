export function Brand({ subtitle = true }: { subtitle?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-left">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-forest shadow-sm">
        <svg viewBox="0 0 32 32" className="size-5" fill="none" aria-hidden="true">
          <path d="M7 24C7 14 14 7 25 7C25 18 18 25 7 24Z" fill="#dcfce7" stroke="white" strokeWidth="1.5" />
          <path d="M7 24L18 13" stroke="var(--color-forest)" strokeWidth="2" strokeLinecap="round" />
          <circle cx="21" cy="11" r="2" fill="var(--color-forest)" />
        </svg>
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block font-bold tracking-tight">TomatoCare <span className="text-forest">AI</span></span>
        {subtitle && <span className="block text-xs font-medium text-muted">Nhận diện bệnh lá cà chua</span>}
      </span>
    </span>
  );
}
