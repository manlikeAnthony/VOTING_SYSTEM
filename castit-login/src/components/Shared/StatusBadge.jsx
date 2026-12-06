const TONE = {
  open: "dark",
  voting: "amber",
  closed: "sand",
  published: "sand",
  upcoming: "sand",
  awaiting: "sand",
  inactive: "sand",
  winner: "green",
  voted: "green",
  active: "green",
  verified: "sand",
  pending: "amber",
  tie: "amber",
  tied: "amber",
};

export default function StatusBadge({ status, children, className = "" }) {
  const key = status.toLowerCase().split(" ")[0];
  return (
    <span className={`badge rounded-pill ci-badge ci-badge--${TONE[key] ?? "sand"} ${className}`}>
      {children ?? status}
    </span>
  );
}
