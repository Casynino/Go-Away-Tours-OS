/**
 * The drawn backdrop used behind staff pages and sign-in screens: dusk over the plains with
 * Kilimanjaro on the horizon. Pure SVG, so it costs a few kilobytes and stays sharp on every screen.
 * `dim` lowers it under working screens so text stays easy to read.
 */
export function Scene({ dim = false }: { dim?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#021413" />
            <stop offset="0.42" stopColor="#053130" />
            <stop offset="0.7" stopColor="#0d5553" />
            <stop offset="0.82" stopColor="#3f7f6c" />
          </linearGradient>
          <radialGradient id="sc-glow" cx="0.68" cy="0.74" r="0.5">
            <stop offset="0" stopColor="#f2b556" stopOpacity="0.75" />
            <stop offset="0.35" stopColor="#e8a23c" stopOpacity="0.28" />
            <stop offset="1" stopColor="#e8a23c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sc-kili" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b6a66" />
            <stop offset="1" stopColor="#0c4543" />
          </linearGradient>
          <symbol id="sc-acacia" viewBox="0 0 200 140">
            <path d="M2 54C18 30 58 20 100 20s82 10 98 32c-22-5-44-2-64 2-22-7-42-3-62 2-22-7-46-5-70-2Z" />
            <path d="M95 50c3 30-1 60-6 90h15c-2-30-1-60 5-90Z" />
            <path d="M99 78C82 66 62 60 42 54l8-4c18 5 38 10 52 20Z" />
            <path d="M103 74c14-10 32-16 52-21l-6-4c-18 4-36 9-48 18Z" />
          </symbol>
        </defs>

        <rect width="1440" height="900" fill="url(#sc-sky)" />

        <g fill="#f3eadb">
          <circle cx="120" cy="90" r="1.3" opacity="0.5" />
          <circle cx="310" cy="160" r="1" opacity="0.35" />
          <circle cx="470" cy="60" r="1.4" opacity="0.45" />
          <circle cx="690" cy="130" r="1" opacity="0.3" />
          <circle cx="860" cy="70" r="1.2" opacity="0.4" />
          <circle cx="1090" cy="150" r="1" opacity="0.3" />
          <circle cx="1260" cy="80" r="1.5" opacity="0.5" />
          <circle cx="1370" cy="210" r="1" opacity="0.3" />
          <circle cx="220" cy="260" r="1" opacity="0.25" />
          <circle cx="1010" cy="250" r="1.1" opacity="0.25" />
        </g>

        <rect width="1440" height="900" fill="url(#sc-glow)" />
        <circle cx="982" cy="668" r="54" fill="#f6c36a" />

        {/* Kilimanjaro: long shoulders, flat snow-streaked summit */}
        <path
          d="M40 720C190 690 300 610 400 540c40-28 70-60 110-74 24-8 40-2 62-6 30-6 46-18 78-16 26 2 40 14 66 18 34 6 52 30 86 62 70 66 170 130 330 176Z"
          fill="url(#sc-kili)"
        />
        <path
          d="M508 468c24-8 40-2 62-6 30-6 46-18 78-16 26 2 40 14 66 18 14 3 26 9 37 17-16-2-26 8-40 4-10 10-22 0-32 12-8-12-22-2-32-10-12 14-22 2-34 12-10-12-24-4-36-10-14 12-26 2-40 8-10-6-20-10-29-29Z"
          fill="#f3eadb"
          opacity="0.82"
        />

        {/* Haze, far ridge, plains */}
        <rect y="640" width="1440" height="120" fill="#e8a23c" opacity="0.08" />
        <path d="M0 728c160-30 300-44 470-30 180 14 300-26 480-22 190 4 320 34 490 22v202H0Z" fill="#0a3d3c" />
        <path d="M0 776c220-26 420-10 640-4 260 8 520-28 800-6v134H0Z" fill="#062b2b" />

        <g fill="#062b2b">
          <use href="#sc-acacia" x="1130" y="640" width="150" height="105" />
          <use href="#sc-acacia" x="250" y="668" width="110" height="77" />
          <use href="#sc-acacia" x="700" y="690" width="84" height="59" />
        </g>

        <path d="M0 822c260-22 520-6 780-10 240-4 440-24 660-8v96H0Z" fill="#031a1a" />
        <g fill="#031a1a">
          <use href="#sc-acacia" x="-40" y="560" width="390" height="273" />
          <use href="#sc-acacia" x="1220" y="650" width="260" height="182" />
        </g>

        {/* Birds heading home */}
        <g fill="none" stroke="#031a1a" strokeWidth="2.2" strokeLinecap="round" opacity="0.8">
          <path d="M880 560q9-9 16 0q8-9 17 0" />
          <path d="M930 536q7-7 13 0q6-7 13 0" />
          <path d="M846 590q6-6 11 0q6-6 11 0" />
        </g>
      </svg>

      {/* Fine grain so the flat colours feel printed rather than digital */}
      <div
        className="absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
      {dim && <div className="absolute inset-0 bg-night/55" />}
    </div>
  );
}
