import { useState } from 'react';
import { amortization, calculateEmi, formatINR, MAX_RATE, toMonths, validate, yearlyBreakdown } from './emi.js';
import { SplitBar } from './Charts.jsx';

/** Light/dark switch. index.html sets the starting theme (saved choice, else the system setting) before React loads. */
function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
    setTheme(next);
  }
  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}

/** A number box plus a slider bound to the same value, with its error message underneath. */
function Field({ id, label, value, onChange, error, min, max, step, sliderMin = min, sliderMax = max, sliderStep = step, children }) {
  const errorId = `${id}-error`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-row">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        {children}
      </div>
      <input
        type="range"
        aria-label={`${label} slider`}
        min={sliderMin}
        max={sliderMax}
        step={sliderStep}
        value={Number(value) || sliderMin}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && (
        <p id={errorId} className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Kpi({ label, value, note, primary }) {
  return (
    <div className={primary ? 'kpi primary' : 'kpi'}>
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
      <span className="kpi-note">{note}</span>
    </div>
  );
}

export default function EmiCalculator() {
  const [amount, setAmount] = useState('1000000');
  const [rate, setRate] = useState('10');
  const [tenure, setTenure] = useState('10');
  const [unit, setUnit] = useState('years');
  const [view, setView] = useState('yearly');

  const errors = validate({ amount, rate, tenure, unit });
  const valid = Object.keys(errors).length === 0;
  const months = toMonths(tenure, unit);
  const result = valid ? calculateEmi(Number(amount), Number(rate), months) : null;
  const schedule = valid ? amortization(Number(amount), Number(rate), months) : [];

  function changeUnit(next) {
    const t = Number(tenure);
    // Keep the same loan length when switching units, if the current value is usable.
    if (!errors.tenure) setTenure(String(next === 'months' ? t * 12 : Math.max(1, Math.round(t / 12))));
    setUnit(next);
  }

  const yearly = valid ? yearlyBreakdown(schedule) : [];
  const rows = view === 'yearly'
    ? yearly.map((y) => ({ period: y.year, paid: y.principal + y.interest, ...y }))
    : schedule.map((m) => ({ period: m.month, paid: m.emi, ...m }));
  const principal = Number(amount);
  const interestPct = result ? Math.round((result.totalInterest / result.totalPayment) * 100) : 0;
  // Assumes the first EMI is due next month.
  const lastEmi = new Date(new Date().getFullYear(), new Date().getMonth() + months, 1)
    .toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">₹</span>
          <div>
            <h1>Loan EMI Calculator</h1>
            <p className="subtitle">Monthly payment, total interest and full repayment plan</p>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <div className="layout">
        <aside className="card inputs">
          <h2 className="card-title">Loan details</h2>
          <form onSubmit={(e) => e.preventDefault()} noValidate>
            <Field id="amount" label="Loan amount (₹)" value={amount} onChange={setAmount} error={errors.amount}
              min={1} step={1000} sliderMin={10000} sliderMax={20000000} sliderStep={10000} />

            <Field id="rate" label="Interest rate (% per year)" value={rate} onChange={setRate} error={errors.rate}
              min={0} max={MAX_RATE} step={0.01} sliderMax={30} sliderStep={0.1} />

            <Field id="tenure" label="Loan tenure" value={tenure} onChange={setTenure} error={errors.tenure}
              min={1} max={unit === 'years' ? 30 : 360} step={1}>
              <select aria-label="Tenure unit" value={unit} onChange={(e) => changeUnit(e.target.value)}>
                <option value="years">years</option>
                <option value="months">months</option>
              </select>
            </Field>
          </form>
        </aside>

        <main className="dashboard">
          {result ? (
            <>
              <section className="kpis" aria-live="polite" aria-label="Loan summary">
                <Kpi primary label="Monthly EMI" value={formatINR(result.emi)} note={`${months} monthly payments`} />
                <Kpi label="Principal" value={formatINR(principal)} note="Amount borrowed" />
                <Kpi label="Total interest" value={formatINR(result.totalInterest)} note={`${interestPct}% of total payment`} />
                <Kpi label="Total payment" value={formatINR(result.totalPayment)} note={`Last EMI in ${lastEmi}`} />
              </section>

              <section className="card full">
                <SplitBar principal={principal} interest={result.totalInterest} />
                <dl className="facts">
                  <div><dt>Number of EMIs</dt><dd>{months}</dd></div>
                  <div><dt>Interest per ₹1 borrowed</dt><dd>{formatINR(result.totalInterest / principal)}</dd></div>
                  <div><dt>Last EMI</dt><dd>{lastEmi}</dd></div>
                </dl>
              </section>

              <section className="card full schedule">
                <div className="card-head">
                  <h2 className="card-title">Repayment schedule</h2>
                  <div className="segmented" role="group" aria-label="Schedule view">
                    {['yearly', 'monthly'].map((v) => (
                      <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
                        {v === 'yearly' ? 'Yearly' : 'Monthly'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">{view === 'yearly' ? 'Year' : 'Month'}</th>
                        <th scope="col">Paid</th>
                        <th scope="col">Principal</th>
                        <th scope="col">Interest</th>
                        <th scope="col">Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.period}>
                          <td>{row.period}</td>
                          <td>{formatINR(row.paid)}</td>
                          <td>{formatINR(row.principal)}</td>
                          <td>{formatINR(row.interest)}</td>
                          <td>{formatINR(row.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <section className="card full empty" aria-live="polite">
              <h2 className="card-title">Nothing to show yet</h2>
              <p>Fix the highlighted loan details to see your EMI, breakdown and repayment schedule.</p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
