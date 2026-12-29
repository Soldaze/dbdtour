export function ScrollReveal({ children, className = '', stagger = 0 }) {
  return (
    <div
      data-sk-reveal=""
      data-reveal-stagger={stagger || undefined}
      className={`reveal-3d ${className}`}
    >
      {children}
    </div>
  )
}
