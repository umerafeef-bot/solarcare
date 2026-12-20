import {
  MAX_PANELS,
  MAX_SELF_SERVE_PANELS,
  PACKAGES,
  PROPERTY_AVERAGES,
  PROPERTY_IDS,
  type PackageId,
  type PropertyId,
} from './constants';

/** Indicative ranges are planning estimates only. They are derived from the proposal numbers. */
export function priceRange(base: number): { low: number; high: number } {
  const low = Math.round((base * 0.85) / 50) * 50;
  const high = Math.round((base * 1.3) / 50) * 50;
  return { low, high };
}

export function formatPKR(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function propertyOf(panelCount: number): PropertyId {
  if (!Number.isFinite(panelCount) || panelCount <= 15) return 'home';
  if (panelCount <= 50) return 'shop';
  if (panelCount <= 250) return 'school';
  if (panelCount <= 600) return 'factory';
  return 'hospital';
}

export function isValidPanelCount(value: unknown): boolean {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= MAX_PANELS;
}

/** True when we cannot price the array on the website and must ask for a custom quote. */
export function isQuoteOnly(panelCount: number): boolean {
  return panelCount > MAX_SELF_SERVE_PANELS;
}

/**
 * Estimated price for a booking. Base figures come straight from the proposal; the
 * panel multiplier is a transparent estimate that rises with array size.
 */
export function estimateForBooking(packageId: PackageId, panelCount: number): {
  estimatedPrice: number | null;
  range: { low: number; high: number } | null;
  isQuote: boolean;
  multiplier: number;
  property: PropertyId;
} {
  const property = propertyOf(panelCount);
  const multiplier = panelMultiplier(panelCount);
  if (packageId === 'commercial' || isQuoteOnly(panelCount)) {
    return {
      estimatedPrice: packageId === 'commercial' ? PACKAGES.commercial.price : null,
      range: packageId === 'commercial' ? { low: PACKAGES.commercial.price, high: Infinity } : null,
      isQuote: true,
      multiplier,
      property,
    };
  }
  const base = PACKAGES[packageId].price;
  const first = Math.round((base * multiplier) / 50) * 50;
  const range = priceRange(first);
  return { estimatedPrice: range.low, range, isQuote: false, multiplier, property };
}

function panelMultiplier(panelCount: number): number {
  const excess = Math.max(0, panelCount - 15);
  return 1 + Math.ceil(excess / 10) * 0.1;
}

/** Helper used by the quote helper and the chat widget: range for a property + panel count. */
export function estimateRangeByProperty(property: PropertyId, panelCount: number): { low: number; high: number } | null {
  if (!isValidPanelCount(panelCount) || !PROPERTY_IDS.includes(property)) return null;
  if (isQuoteOnly(panelCount)) return null;
  const base = PROPERTY_AVERAGES[property] * panelMultiplier(panelCount);
  return priceRange(base);
}

export function annualValue(packageId: PackageId): number | null {
  const pkg = PACKAGES[packageId];
  if (packageId === 'annual') return Math.round(pkg.price * 4 + 600);
  return pkg.price * Math.max(1, pkg.visitsPerYear);
}

/** Yearly saving shown only when both numbers are estimates from the same proposal. */
export function savingsVsOneTime(packageId: PackageId): number | null {
  const pkg = PACKAGES[packageId];
  if (!pkg.recurringPlan) return null;
  return (PACKAGES.one_time.price - pkg.price) * pkg.visitsPerYear;
}