export function PlantIllustration() {
  return (
    <div className="plant-card" aria-label="Minh họa cây cà chua và vùng quét lá bằng AI" role="img">
      <svg viewBox="0 0 620 620" className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow"><feDropShadow dx="0" dy="18" stdDeviation="18" floodOpacity=".12" /></filter>
          <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M 30 0 L 0 0 0 30" fill="none" stroke="#174d36" strokeOpacity=".06" /></pattern>
        </defs>
        <rect x="20" y="20" width="580" height="580" rx="34" fill="#f1f4e9" />
        <rect x="20" y="20" width="580" height="580" rx="34" fill="url(#grid)" />
        <ellipse cx="311" cy="537" rx="185" ry="30" fill="#173e2e" opacity=".09" />
        <path d="M306 529c18-130 14-263-16-388" fill="none" stroke="#275e43" strokeWidth="13" strokeLinecap="round" />
        <path d="M298 412c-63-36-104-85-127-144M300 355c57-43 88-91 103-142M294 277c-49-29-79-66-94-111" fill="none" stroke="#3d7653" strokeWidth="9" strokeLinecap="round" />
        <g fill="#6e9b59" stroke="#275e43" strokeWidth="4">
          <path d="M171 268c-76 5-108-47-106-91 63-12 111 15 106 91Z" />
          <path d="M404 213c72-14 113 27 120 70-59 27-111 12-120-70Z" />
          <path d="M200 166c-57-17-74-64-61-97 52 0 83 35 61 97Z" />
          <path d="M298 411c-79 16-124-24-135-70 61-32 121-16 135 70Z" />
          <path d="M300 356c77 8 113-35 116-80-65-20-116 6-116 80Z" />
        </g>
        <g fill="#d7593f" stroke="#9e3426" strokeWidth="4" filter="url(#shadow)">
          <circle cx="351" cy="401" r="47" /><circle cx="248" cy="456" r="42" /><circle cx="371" cy="484" r="39" />
        </g>
        <g fill="#2e6c47"><path d="m351 350 10 22 25-7-15 20 17 17-25-5-12 23-3-25-26-1 22-13-8-24 20 16Z" /><path d="m248 410 9 19 21-6-12 17 14 15-21-4-10 20-2-22-22-1 18-11-7-20 17 13Z" /></g>
        <rect x="118" y="132" width="250" height="190" rx="20" fill="none" stroke="#d7593f" strokeWidth="5" strokeDasharray="14 10" />
        <g fill="#d7593f"><path d="M118 165v-33h33" fill="none" stroke="#d7593f" strokeWidth="9" /><path d="M335 132h33v33" fill="none" stroke="#d7593f" strokeWidth="9" /><path d="M118 289v33h33" fill="none" stroke="#d7593f" strokeWidth="9" /><path d="M335 322h33v-33" fill="none" stroke="#d7593f" strokeWidth="9" /></g>
        <g transform="translate(390 100)" filter="url(#shadow)"><rect width="170" height="88" rx="18" fill="white" /><circle cx="29" cy="30" r="10" fill="#d7593f" /><text x="48" y="35" fontFamily="sans-serif" fontSize="14" fontWeight="700" fill="#183126">Đang quan sát lá</text><rect x="20" y="57" width="130" height="7" rx="4" fill="#e5eadf" /><rect x="20" y="57" width="88" height="7" rx="4" fill="#4e8a59" /></g>
      </svg>
      <div className="absolute bottom-5 left-5 rounded-2xl border border-white/70 bg-white/90 px-4 py-3 shadow-lg backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-[.14em] text-leaf">AI hỗ trợ quan sát</p>
        <p className="mt-1 text-sm text-muted">Chuyên gia vẫn là người quyết định</p>
      </div>
    </div>
  );
}

