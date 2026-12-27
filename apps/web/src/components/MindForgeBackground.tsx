export function MindForgeBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#060612]"
      aria-hidden="true"
    >
      {/* Layer 1: Radial Aurora Mesh Gradients */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            "radial-gradient(circle at 15% 15%, rgba(109, 40, 217, 0.32), transparent 50%)",
            "radial-gradient(circle at 85% 80%, rgba(6, 182, 212, 0.20), transparent 50%)",
            "radial-gradient(circle at 50% 45%, rgba(99, 102, 241, 0.10), transparent 60%)",
          ].join(", "),
        }}
      />

      {/* Layer 2: Subtle 48px Geometric Grid Watermark */}
      <div
        className="absolute inset-0 opacity-100"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Layer 3: Neural Constellation / Synaptic SVG Network */}
      <svg
        className="absolute inset-0 h-full w-full opacity-70"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <g stroke="rgba(167, 139, 250, 0.08)" strokeWidth="1">
          <path d="M120 180 L290 110 L460 210 L620 130 L840 190" />
          <path d="M290 110 L350 320 L540 370 L620 130" />
          <path d="M980 140 L1140 230 L1320 160" />
          <path d="M1140 230 L1080 430 L1270 540 L1380 420" />
          <path d="M160 580 L340 650 L510 540 L720 680" />
          <path d="M840 720 L1040 630 L1220 760" />
        </g>
        <g fill="rgba(167, 139, 250, 0.16)">
          <circle cx="120" cy="180" r="2.5" />
          <circle cx="290" cy="110" r="3" />
          <circle cx="460" cy="210" r="2" />
          <circle cx="620" cy="130" r="2.5" />
          <circle cx="840" cy="190" r="2" />
          <circle cx="350" cy="320" r="2.5" />
          <circle cx="540" cy="370" r="2" />
          <circle cx="1140" cy="230" r="3" fill="rgba(34, 211, 238, 0.2)" />
          <circle cx="1080" cy="430" r="2.5" />
          <circle cx="1270" cy="540" r="3" fill="rgba(34, 211, 238, 0.18)" />
          <circle cx="340" cy="650" r="2.5" />
          <circle cx="1040" cy="630" r="2.5" />
        </g>
      </svg>

      {/* Layer 4: Subtle Floating Ambient Shapes */}
      <div className="animate-float-slow absolute top-[14%] right-[8%] hidden h-28 w-28 rotate-12 rounded-2xl border border-violet-400/10 bg-violet-500/[0.03] backdrop-blur-[2px] lg:block" />
      <div className="animate-float-slow-delayed absolute bottom-[12%] left-[6%] hidden h-24 w-24 -rotate-12 rounded-2xl border border-cyan-400/10 bg-cyan-500/[0.03] backdrop-blur-[2px] lg:block" />
    </div>
  );
}
