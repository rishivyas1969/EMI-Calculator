# Loan EMI Calculator

A small React component that calculates the monthly EMI and total interest for a loan, with input validation and a month-by-month repayment schedule.

## Run it

Requires Node 18+.

```bash
npm install
npm run dev     # start the app at http://localhost:5173
npm test        # run the unit tests (Vitest)
npm run build   # production build into dist/
```

## Features

- **Dashboard layout**: loan inputs in a sticky panel on the left; summary cards, the principal vs interest breakdown and the schedule on the right. Stacks into one column on tablets and phones.
- Inputs for **loan amount**, **annual interest rate** and **tenure** (in years or months). Each input has a number box and a slider that stay in sync.
- **Validation as you type**, with a message under each invalid field. Results are hidden until every field is valid.
- Output: **monthly EMI**, **total interest** and **total payment**, formatted in ₹ with Indian digit grouping (₹10,00,000).
- **Principal vs interest bar**: shows how much of the total payment is principal and how much is interest, with both amounts and percentages written out. Built with plain HTML and CSS, with no chart library.
- **Light and dark mode**: follows the system setting at first, then remembers the choice from the toggle. The principal and interest colors are a colorblind-safe blue/orange pair, with separate shades for each mode.
- A **repayment schedule** with a Yearly / Monthly switch, splitting each payment into principal and interest, with the remaining balance.
- Summary facts: number of EMIs, interest paid per ₹1 borrowed, and the month of the last EMI (assuming the first EMI is due next month).
- Accessible: every input has a label, invalid fields set `aria-invalid` and point to their error message, and results are announced through an `aria-live` region.

## How the EMI is calculated

Standard reducing-balance formula:

```
EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
```

- `P` = loan amount
- `r` = monthly interest rate = annual rate ÷ 12 ÷ 100
- `n` = tenure in months

At a 0% rate the formula would divide by zero, so the EMI is simply `P ÷ n`.

Total payment = `EMI × n`, and total interest = total payment − `P`.

Example: ₹10,00,000 at 10% for 10 years gives an EMI of ₹13,215.07 and total interest of ₹5,85,808.

## Validation rules

| Field | Rule |
| --- | --- |
| Loan amount | Required. More than ₹0 and at most ₹10,00,00,000 (10 crore). |
| Interest rate | Required. Between 0% and 50% per year (decimals allowed). |
| Tenure | Required. A whole number from 1 to 30 years, or 1 to 360 months. |

## Project structure

```
src/
  emi.js             # pure logic: calculateEmi, amortization, yearlyBreakdown, validate, formatting
  emi.test.js        # unit tests for the logic
  EmiCalculator.jsx  # the React component (form, results, schedule, theme toggle)
  Charts.jsx         # SplitBar (principal vs interest)
  main.jsx           # mounts the component
  styles.css
```

The calculation and validation live in `emi.js` with no React code, so they can be tested and reused on their own. The component only handles state and rendering.

## Assumptions

- Interest is compounded monthly on the reducing balance, the usual method for Indian bank loans.
- Values are not rounded during the calculation, only when displayed (to 2 decimal places). In the repayment schedule, the final month pays off whatever is left, so the balance always ends at exactly ₹0.
- The sliders cover common ranges (₹10,000 to ₹2 crore, 0% to 30%). You can type values outside those ranges in the number box, up to the validation limits.
