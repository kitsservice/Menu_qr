export function CupSteamIcon({ className = 'h-12 w-12 text-[#E89B7B]' }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Outer Crest Ring */}
      <circle
        cx="40"
        cy="40"
        r="36"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeOpacity="0.85"
      />
      <circle
        cx="40"
        cy="40"
        r="31"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="3 3"
        strokeOpacity="0.45"
      />

      {/* X-Spark Aroma Emblem */}
      <path
        d="M40 12L42.2 17.8L48 20L42.2 22.2L40 28L37.8 22.2L32 20L37.8 17.8L40 12Z"
        fill="currentColor"
      />
      {/* Delicate Side Steam Curves */}
      <path
        d="M28 28C26.5 24.5 29 22 27.5 18.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      <path
        d="M52 28C50.5 24.5 53 22 51.5 18.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />

      {/* Espresso Cup Body */}
      <path
        d="M23 34H53V44C53 52.284 46.284 59 38 59C29.716 59 23 52.284 23 44V34Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Cup Handle */}
      <path
        d="M53 37H56.5C59.538 37 62 39.462 62 42.5C62 45.538 59.538 48 56.5 48H52.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Saucer */}
      <path
        d="M20 63H56"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LeafEmblemIcon({ className = 'h-6 w-6 text-white' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Clean Menu Cup & Steam Mark for Center Nav Button */}
      <path
        d="M12.5 8.5C11.8 7 13.2 5.8 12.5 4.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M17.5 8.5C16.8 7 18.2 5.8 17.5 4.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M7 12H22V17.5C22 21.642 18.642 25 14.5 25C10.358 25 7 21.642 7 17.5V12Z"
        fill="currentColor"
      />
      <path
        d="M22 13.5H24C25.657 13.5 27 14.843 27 16.5C27 18.157 25.657 19.5 24 19.5H21.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M6.5 27.5H22.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
