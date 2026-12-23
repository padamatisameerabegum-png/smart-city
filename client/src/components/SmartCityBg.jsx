export function SmartCityBg({ children }) {
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-[#0B2352] text-white">
      {/* Subtle animated grid overlay */}
      <div className="pointer-events-none absolute inset-0 city-grid-bg opacity-80" />

      {/* Atmospheric radial blue glows */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-[520px] w-[520px] rounded-full bg-blue-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/4 -right-24 h-[460px] w-[460px] rounded-full bg-sky-500/15 blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[340px] w-[620px] rounded-full bg-indigo-600/15 blur-[110px]" />

      {/* Crisp Smart City skyline vector silhouette along bottom */}
      <svg
        className="pointer-events-none fixed bottom-0 left-0 right-0 w-full h-44 md:h-60 opacity-25"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Distant skyline layer */}
        <path
          d="M0 240V165H48V130H88V165H132V98H188V165H240V118H292V165H350V78H412V165H460V126H522V165H590V60H658V165H712V112H774V165H832V84H902V165H960V132H1016V165H1074V68H1136V165H1190V115H1248V165H1306V94H1364V165H1440V240H0Z"
          fill="#0F2C63"
        />
        {/* Foreground illuminated smart buildings */}
        <path
          d="M0 240V195H70V152H124V195H190V120H242V195H310V145H368V195H440V104H492V195H558V158H624V195H690V92H750V195H818V140H876V195H946V116H1004V195H1068V148H1126V195H1200V102H1262V195H1330V138H1390V195H1440V240H0Z"
          fill="#061229"
        />
        {/* AI data links & glowing IoT sensor nodes */}
        <path
          d="M190 120 Q320 40 440 104 T690 92 T946 116 T1200 102 T1390 138"
          stroke="#38BDF8"
          strokeWidth="1.5"
          strokeDasharray="5 6"
          opacity="0.7"
        />
        <circle cx="190" cy="120" r="4" fill="#38BDF8" className="pulse-dot" />
        <circle cx="440" cy="104" r="4.5" fill="#60A5FA" className="pulse-dot" />
        <circle cx="690" cy="92" r="5" fill="#7DD3FC" className="pulse-dot" />
        <circle cx="946" cy="116" r="4" fill="#38BDF8" className="pulse-dot" />
        <circle cx="1200" cy="102" r="4.5" fill="#60A5FA" className="pulse-dot" />
      </svg>

      {/* Main content */}
      <div className="relative z-10 min-h-screen flex flex-col">{children}</div>
    </div>
  );
}
