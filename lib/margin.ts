export interface MarginInputs {
  selectedCodes: string[];
  packagePrices: Record<string, number>;
  totalUpfront: number;
  monthlyRecurring: number;
  markupPct: number;
}

export interface MarginResult {
  baseCost: number;
  revenue: number;
  markupRevenue: number;
  marginPct: number;
  flagged: boolean;
}

export const MARGIN_FLOOR = 0.55;

/**
 * baseCost      = sum of selected packages' default_price
 * revenue       = totalUpfront + monthlyRecurring * 12 (annualized view)
 * markupRevenue = revenue * (1 + markupPct/100)
 * margin        = (markupRevenue - baseCost) / markupRevenue
 */
export function computeMargin(inputs: MarginInputs): MarginResult {
  const { selectedCodes, packagePrices, totalUpfront, monthlyRecurring, markupPct } = inputs;
  const baseCost = selectedCodes.reduce((sum, code) => sum + (packagePrices[code] ?? 0), 0);
  const revenue = (totalUpfront || 0) + (monthlyRecurring || 0) * 12;
  const markupRevenue = revenue * (1 + (markupPct || 0) / 100);
  const marginPct = markupRevenue > 0 ? (markupRevenue - baseCost) / markupRevenue : 0;
  return {
    baseCost,
    revenue,
    markupRevenue,
    marginPct,
    flagged: marginPct < MARGIN_FLOOR,
  };
}

export function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

export function formatPct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}
