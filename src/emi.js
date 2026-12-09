export const MAX_AMOUNT = 100_000_000; // ₹10 crore
export const MAX_RATE = 50;
export const MAX_MONTHS = 360;

export const formatINR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format;

/** Tenure in months, from the value typed and the chosen unit. */
export const toMonths = (tenure, unit) => (unit === 'years' ? Number(tenure) * 12 : Number(tenure));

/** Monthly EMI, total payment and total interest for a reducing-balance loan. */
export function calculateEmi(principal, annualRate, months) {
  const r = annualRate / 12 / 100;
  // At 0% the standard formula divides by zero: the loan is simply split into equal parts.
  const emi = r === 0 ? principal / months : (principal * r * (1 + r) ** months) / ((1 + r) ** months - 1);
  const totalPayment = emi * months;
  return { emi, totalPayment, totalInterest: totalPayment - principal };
}

/** Month-by-month split of each EMI into interest and principal. */
export function amortization(principal, annualRate, months) {
  const r = annualRate / 12 / 100;
  const { emi } = calculateEmi(principal, annualRate, months);
  const rows = [];
  let balance = principal;
  for (let month = 1; month <= months; month++) {
    const interest = balance * r;
    // The last month pays off whatever is left, so floating-point drift never leaves a stray balance.
    const principalPaid = month === months ? balance : emi - interest;
    balance -= principalPaid;
    rows.push({ month, emi: principalPaid + interest, principal: principalPaid, interest, balance });
  }
  return rows;
}

/** Sums the monthly schedule into loan years (months 1–12 = year 1, ...), with the balance left at each year's end. */
export function yearlyBreakdown(rows) {
  const years = [];
  for (const row of rows) {
    const i = Math.ceil(row.month / 12) - 1;
    years[i] ??= { year: i + 1, principal: 0, interest: 0, balance: 0 };
    years[i].principal += row.principal;
    years[i].interest += row.interest;
    years[i].balance = row.balance;
  }
  return years;
}

/** Field values arrive as strings from the inputs. Returns { field: message } for each invalid field. */
export function validate({ amount, rate, tenure, unit }) {
  const errors = {};
  const isBlank = (v) => String(v).trim() === '';

  const a = Number(amount);
  if (isBlank(amount)) errors.amount = 'Enter a loan amount.';
  else if (!Number.isFinite(a) || a <= 0) errors.amount = 'Amount must be greater than 0.';
  else if (a > MAX_AMOUNT) errors.amount = 'Amount cannot be more than ₹10,00,00,000.';

  const r = Number(rate);
  if (isBlank(rate)) errors.rate = 'Enter an interest rate.';
  else if (!Number.isFinite(r) || r < 0) errors.rate = 'Interest rate cannot be negative.';
  else if (r > MAX_RATE) errors.rate = `Interest rate cannot be more than ${MAX_RATE}%.`;

  const t = Number(tenure);
  const maxTenure = unit === 'years' ? MAX_MONTHS / 12 : MAX_MONTHS;
  if (isBlank(tenure)) errors.tenure = 'Enter a loan tenure.';
  else if (!Number.isInteger(t) || t < 1) errors.tenure = `Tenure must be a whole number of ${unit}, at least 1.`;
  else if (t > maxTenure) errors.tenure = `Tenure cannot be more than ${maxTenure} ${unit}.`;

  return errors;
}
