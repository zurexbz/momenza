import type { ReactNode } from "react";

export function BrowserPanel({
  title,
  badge,
  children,
  className = "",
}: {
  title: string;
  badge?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`browser-panel ${className}`}>
      <header className="browser-panel__bar">
        <span className="window-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <strong>{title}</strong>
        {badge ? <span className="mini-badge">{badge}</span> : <span />}
      </header>
      <div className="browser-panel__body">{children}</div>
    </section>
  );
}
