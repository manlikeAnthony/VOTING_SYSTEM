// Tan info strip used at the bottom of many screens.
export default function Note({ icon = "bi-lock", children, className = "" }) {
  return (
    <div className={`ci-note d-flex align-items-center gap-3 px-3 py-3 ${className}`}>
      <i className={`bi ${icon} fs-5`} />
      <span>{children}</span>
    </div>
  );
}
