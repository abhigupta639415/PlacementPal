// CTC → in-hand salary for salaried employees in India, new tax regime, FY 2026-27.
// All amounts are whole rupees per year unless the name says "monthly".
//
// Rules (checked December 2026):
//  - New regime slabs: 0–4L nil, 4–8L 5%, 8–12L 10%, 12–16L 15%, 16–20L 20%, 20–24L 25%, above 24L 30%
//  - Standard deduction ₹75,000 for salaried individuals
//  - Section 87A rebate up to ₹60,000 when taxable income ≤ ₹12 lakh, with marginal relief just above it
//  - Health & education cess 4%
//  - Professional tax is NOT deductible under the new regime (it still reduces take-home)
//  - EPF: 12% of basic from employee and employer; the statutory wage ceiling is ₹25,000/month
//    from 17 Sept 2026 (was ₹15,000), so "capped" PF is at most ₹3,000/month each
//  - Gratuity is usually shown inside CTC at 4.81% of basic and is not paid monthly

export const TAX_YEAR = 'FY 2026-27';
export const STANDARD_DEDUCTION = 75_000;
export const REBATE_LIMIT = 12_00_000;
export const REBATE_MAX = 60_000;
export const CESS = 0.04;
export const PF_RATE = 0.12;
export const PF_WAGE_CEILING_MONTHLY = 25_000;
export const GRATUITY_RATE = 0.0481;

const SLABS = [
  [4_00_000, 0],
  [8_00_000, 0.05],
  [12_00_000, 0.1],
  [16_00_000, 0.15],
  [20_00_000, 0.2],
  [24_00_000, 0.25],
  [Infinity, 0.3],
];

/** Tax before rebate and cess, on taxable income. */
export function slabTax(taxable) {
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of SLABS) {
    if (taxable > lower) tax += (Math.min(taxable, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

/** Income tax (incl. rebate, marginal relief and cess) on gross salary, new regime. */
export function incomeTax(grossSalary) {
  const taxable = Math.max(0, grossSalary - STANDARD_DEDUCTION);
  let tax = slabTax(taxable);
  if (taxable <= REBATE_LIMIT) tax = Math.max(0, tax - REBATE_MAX);
  // Marginal relief: just above ₹12L you never pay more tax than the income above ₹12L.
  else tax = Math.min(tax, taxable - REBATE_LIMIT);
  return Math.round(tax * (1 + CESS));
}

export const PF_MODES = [
  { id: 'capped', label: 'On ₹25,000 cap', hint: '12% of basic, up to ₹3,000 a month (common for freshers)' },
  { id: 'full', label: 'On full basic', hint: '12% of your whole basic pay' },
  { id: 'none', label: 'No PF', hint: 'Some startups and stipends' },
];

export const DEFAULT_OFFER = {
  ctc: 12_00_000,
  variable: 0, // performance bonus inside CTC, paid yearly
  joiningBonus: 0, // one-time, usually outside CTC
  basicPct: 50, // Labour Codes: basic (wages) is usually at least 50% of pay
  pfMode: 'capped',
  gratuityInCtc: true,
  professionalTax: 2_400, // ₹200/month in most states that levy it; 0 in some
};

/**
 * Break an offer down into what actually reaches your bank account.
 * @returns per-year and per-month figures, all rounded to whole rupees
 */
export function breakdown(input) {
  const o = { ...DEFAULT_OFFER, ...input };
  const ctc = Math.max(0, Number(o.ctc) || 0);
  const variable = Math.min(ctc, Math.max(0, Number(o.variable) || 0));
  const fixed = ctc - variable;
  const basic = fixed * (Math.min(100, Math.max(0, Number(o.basicPct) || 0)) / 100);

  const pfBaseMonthly =
    o.pfMode === 'none' ? 0 : o.pfMode === 'capped' ? Math.min(basic / 12, PF_WAGE_CEILING_MONTHLY) : basic / 12;
  const employeePf = pfBaseMonthly * 12 * PF_RATE;
  const employerPf = employeePf; // inside CTC, goes to your PF account, not your salary
  const gratuity = o.gratuityInCtc ? basic * GRATUITY_RATE : 0;

  const fixedCash = Math.max(0, fixed - employerPf - gratuity); // gross fixed salary paid out
  // No job, no professional tax — avoids a phantom deduction on a zero/invalid CTC.
  const professionalTax = ctc > 0 ? Math.max(0, Number(o.professionalTax) || 0) : 0;

  const taxOnFixed = incomeTax(fixedCash);
  const taxTotal = incomeTax(fixedCash + variable);
  const taxOnVariable = taxTotal - taxOnFixed;

  const monthlyInHand = (fixedCash - employeePf - professionalTax - taxOnFixed) / 12;
  const variableInHand = variable - taxOnVariable;
  const joiningBonus = Math.max(0, Number(o.joiningBonus) || 0);
  // Joining bonus is taxed at your marginal rate in year one.
  const joiningInHand = joiningBonus - (incomeTax(fixedCash + variable + joiningBonus) - taxTotal);

  const r = Math.round;
  // Round each figure once, then build totals from those rounded figures so
  // yearOneCash always equals the sum a person would get adding up the lines above it.
  const monthlyInHandR = r(monthlyInHand);
  const variableInHandR = r(variableInHand);
  const joiningInHandR = r(joiningInHand);
  return {
    ctc: r(ctc),
    fixed: r(fixed),
    variable: r(variable),
    basic: r(basic),
    employerPf: r(employerPf),
    employeePf: r(employeePf),
    gratuity: r(gratuity),
    grossSalary: r(fixedCash + variable),
    professionalTax: r(professionalTax),
    incomeTax: r(taxTotal),
    monthlyInHand: monthlyInHandR,
    variableInHand: variableInHandR,
    joiningInHand: joiningInHandR,
    yearOneCash: monthlyInHandR * 12 + variableInHandR + joiningInHandR,
    pfSavedPerYear: r(employeePf + employerPf),
    effectiveTaxRate: fixedCash + variable > 0 ? taxTotal / (fixedCash + variable) : 0,
    highIncomeWarning: fixedCash + variable > 50_00_000,
  };
}

/** ₹12,34,567 → "₹12,34,567"; 1250000 with { short: true } → "₹12.5L" */
export function rupees(value, { short = false } = {}) {
  const v = Math.round(Number(value) || 0);
  if (short && Math.abs(v) >= 1_00_000) {
    const lakhs = v / 1_00_000;
    return `₹${lakhs >= 100 ? (lakhs / 100).toFixed(2).replace(/\.?0+$/, '') + 'Cr' : lakhs.toFixed(2).replace(/\.?0+$/, '') + 'L'}`;
  }
  return `₹${v.toLocaleString('en-IN')}`;
}

/** Parse "12 LPA", "12.5L", "15,00,000", "1.2cr" → rupees. Returns NaN if not understood. */
export function parseCtc(input) {
  const s = String(input ?? '').toLowerCase().replace(/[,₹\s]/g, '');
  const m = s.match(/^(\d+(?:\.\d+)?)(lpa|l|lakh|lakhs|lac|cr|crore|k)?$/);
  if (!m) return NaN;
  const n = Number(m[1]);
  const unit = m[2];
  if (!unit) return Math.round(n);
  if (unit === 'k') return Math.round(n * 1_000);
  if (unit.startsWith('c')) return Math.round(n * 1_00_00_000);
  return Math.round(n * 1_00_000);
}
