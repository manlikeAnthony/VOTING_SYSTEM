// Colours come from the theme in Layout.css (admin and voter look different)
export default function StatusBadge({ status, children, className = "" }) {
  const key = status.toLowerCase().split(" ")[0];
  return (
    <span className={`badge rounded-pill ci-badge ci-badge--${key} ${className}`}>
      {children ?? status}
    </span>
  );
}
