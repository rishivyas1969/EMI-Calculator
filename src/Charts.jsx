import { formatINR } from './emi.js';

/** How the total payment splits into principal and interest: one bar, both parts labelled. */
export function SplitBar({ principal, interest }) {
  const principalPct = Math.round((principal / (principal + interest)) * 100);
  return (
    <figure className="chart">
      <figcaption>Principal vs interest</figcaption>
      <div
        className="split-bar"
        role="img"
        aria-label={`Principal ${principalPct}% and interest ${100 - principalPct}% of the total payment`}
      >
        <span className="seg principal" style={{ flexGrow: principal }} />
        {interest > 0 && <span className="seg interest" style={{ flexGrow: interest }} />}
      </div>
      <ul className="legend">
        <li>
          <span className="swatch principal" aria-hidden="true" />
          Principal <strong>{formatINR(principal)}</strong> <span className="muted">· {principalPct}%</span>
        </li>
        <li>
          <span className="swatch interest" aria-hidden="true" />
          Interest <strong>{formatINR(interest)}</strong> <span className="muted">· {100 - principalPct}%</span>
        </li>
      </ul>
    </figure>
  );
}
