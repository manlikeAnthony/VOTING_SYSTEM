export const initials = (name) =>
  name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export const makeCode = () => {
  const pool = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (n) => Array.from({ length: n }, () => pool[Math.floor(Math.random() * pool.length)]).join("");
  return `CI-${pick(4)}-${pick(4)}`;
};
