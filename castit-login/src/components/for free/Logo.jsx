export default function Logo({ dark = true, tagline = true, size = 56 }) {
  const text = dark ? "#111" : "#fff";
  return (
    <div className="d-flex align-items-center gap-3">
      <svg width={size} height={size} viewBox="0 0 112 112" aria-hidden="true">
        <rect width="112" height="112" rx="24" fill="#2f4a28" />
        <rect x="36" y="16" width="34" height="42" rx="3" fill="#b5c488" />
        <path d="M44 38l6 6 11-12" fill="none" stroke="#1d2f19" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="82" cy="22" r="7" fill="#c97b5a" />
        <rect x="28" y="56" width="56" height="6" rx="3" fill="#1d2f19" />
        <rect x="22" y="62" width="68" height="34" rx="6" fill="#f1ead8" />
      </svg>
      <div>
        <div className="lh-1" style={{ fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: size * 0.55, color: text }}>
          Cast<span style={{ color: "#c97b5a" }}>It</span>
        </div>
        {tagline && (
          <div className="mt-1" style={{ fontSize: 11, letterSpacing: "0.06em", color: dark ? "#333" : "rgba(255,255,255,.7)" }}>
            Your voice. Your vote.
          </div>
        )}
      </div>
    </div>
  );
}
