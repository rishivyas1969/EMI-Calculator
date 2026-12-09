import { describe, expect, it } from 'vitest';
import { amortization, calculateEmi, toMonths, validate, yearlyBreakdown } from './emi.js';

describe('calculateEmi', () => {
  it('matches a known bank EMI value', () => {
    // ₹10,00,000 at 10% for 10 years → ₹13,215.07 per month
    const { emi, totalInterest, totalPayment } = calculateEmi(1_000_000, 10, 120);
    expect(emi).toBeCloseTo(13215.07, 2);
    expect(totalPayment).toBeCloseTo(emi * 120, 6);
    expect(totalInterest).toBeCloseTo(totalPayment - 1_000_000, 6);
  });

  it('handles a 0% interest rate without dividing by zero', () => {
    expect(calculateEmi(120_000, 0, 12)).toEqual({ emi: 10_000, totalPayment: 120_000, totalInterest: 0 });
  });
});

describe('amortization', () => {
  it('repays the whole principal and ends at a zero balance', () => {
    const rows = amortization(500_000, 8.5, 60);
    expect(rows).toHaveLength(60);
    expect(rows.reduce((sum, r) => sum + r.principal, 0)).toBeCloseTo(500_000, 6);
    expect(rows.at(-1).balance).toBe(0);
    expect(rows.reduce((sum, r) => sum + r.interest, 0)).toBeCloseTo(calculateEmi(500_000, 8.5, 60).totalInterest, 4);
  });
});

describe('yearlyBreakdown', () => {
  it('groups months into years and keeps the totals', () => {
    const rows = amortization(300_000, 9, 30); // 2.5 years → 3 groups, the last one partial
    const years = yearlyBreakdown(rows);
    expect(years.map((y) => y.year)).toEqual([1, 2, 3]);
    expect(years.reduce((s, y) => s + y.principal, 0)).toBeCloseTo(300_000, 6);
    expect(years[0].balance).toBe(rows[11].balance);
    expect(years.at(-1).balance).toBe(0);
  });
});

describe('validate', () => {
  const ok = { amount: '1000000', rate: '10', tenure: '10', unit: 'years' };

  it('accepts valid input', () => {
    expect(validate(ok)).toEqual({});
    expect(validate({ ...ok, rate: '0' })).toEqual({});
  });

  it('rejects blank fields', () => {
    expect(Object.keys(validate({ amount: '', rate: ' ', tenure: '', unit: 'years' }))).toEqual(['amount', 'rate', 'tenure']);
  });

  it('rejects out-of-range and malformed values', () => {
    expect(validate({ ...ok, amount: '0' }).amount).toBeDefined();
    expect(validate({ ...ok, amount: '-5' }).amount).toBeDefined();
    expect(validate({ ...ok, amount: '100000001' }).amount).toBeDefined();
    expect(validate({ ...ok, rate: '-1' }).rate).toBeDefined();
    expect(validate({ ...ok, rate: '51' }).rate).toBeDefined();
    expect(validate({ ...ok, tenure: '2.5' }).tenure).toBeDefined();
    expect(validate({ ...ok, tenure: '31' }).tenure).toBeDefined();
    expect(validate({ ...ok, tenure: '360', unit: 'months' })).toEqual({});
    expect(validate({ ...ok, tenure: '361', unit: 'months' }).tenure).toBeDefined();
  });

  it('converts tenure to months', () => {
    expect(toMonths('5', 'years')).toBe(60);
    expect(toMonths('7', 'months')).toBe(7);
  });
});
