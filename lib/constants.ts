export const SITE = {
  name: 'SolarCare',
  headline: 'Clean Panels. Full Power.',
  tagline:
    "Don't let dust reduce the value of your solar investment. Keep your panels clean with SolarCare!",
  phoneDisplay: '0334-1403786',
  phoneTel: '+923341403786',
  whatsappIntl: '923341403786',
  email: 'solarcare@gmail.com',
  website: 'SolarCare.com',
  address: 'GIFT University, Gujranwala, Punjab, Pakistan',
  mapUrl:
    'https://www.google.com/maps/search/?api=1&query=GIFT+University+Gujranwala+Punjab+Pakistan',
  city: 'Gujranwala',
} as const;

export function whatsappUrl(message?: string): string {
  const base = `https://wa.me/${SITE.whatsappIntl}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const PACKAGE_IDS = ['one_time', 'monthly', 'quarterly', 'annual', 'commercial'] as const;
export type PackageId = (typeof PACKAGE_IDS)[number];

export type PackageMeta = {
  id: PackageId;
  price: number;
  visitsPerYear: number;
  unit: 'per_visit' | 'from_per_visit';
  recurringPlan: boolean;
  autoNext: boolean;
  intervalDays?: number;
  popular?: boolean;
  customQuote?: boolean;
};

/**
 * Planning estimates from the SolarCare business proposal.
 * Prices are per visit for a typical 10–15 panel home array unless stated otherwise.
 */
export const PACKAGES: Record<PackageId, PackageMeta> = {
  one_time: { id: 'one_time', price: 3500, visitsPerYear: 1, unit: 'per_visit', recurringPlan: false, autoNext: false },
  monthly: {
    id: 'monthly',
    price: 2500,
    visitsPerYear: 12,
    unit: 'per_visit',
    recurringPlan: true,
    autoNext: true,
    intervalDays: 30,
  },
  quarterly: {
    id: 'quarterly',
    price: 2200,
    visitsPerYear: 4,
    unit: 'per_visit',
    recurringPlan: true,
    autoNext: true,
    intervalDays: 91,
    popular: true,
  },
  annual: {
    id: 'annual',
    price: 1800,
    visitsPerYear: 4,
    unit: 'per_visit',
    recurringPlan: true,
    autoNext: true,
    intervalDays: 91,
  },
  commercial: {
    id: 'commercial',
    price: 15000,
    visitsPerYear: 12,
    unit: 'from_per_visit',
    recurringPlan: false,
    autoNext: false,
    customQuote: true,
  },
};

export const PROPERTY_IDS = ['home', 'shop', 'school', 'factory', 'hospital'] as const;
export type PropertyId = (typeof PROPERTY_IDS)[number];
export const PROPERTY_AVERAGES: Record<PropertyId, number> = {
  home: 2200,
  shop: 2800,
  school: 6500,
  factory: 15000,
  hospital: 18000,
};

export const ROOF_IDS = ['flat_concrete', 'tin_pitched', 'elevated_ground', 'other'] as const;
export type RoofId = (typeof ROOF_IDS)[number];

/** The order doubles as the suggested route sequence (central → outer areas). */
export const AREA_IDS = [
  'satellite_town',
  'model_town',
  'peoples_colony',
  'wapda_town',
  'dc_colony',
  'gulshan_colony',
  'cantt',
  'sialkot_road',
  'gt_road',
  'kamoke_road',
  'other',
] as const;
export type AreaId = (typeof AREA_IDS)[number];

export const PAYMENT_IDS = ['cash', 'bank_transfer', 'mobile_wallet'] as const;
export type PaymentId = (typeof PAYMENT_IDS)[number];

export const SLOT_IDS = ['07:00-09:00', '09:00-11:00', '16:00-18:00'] as const;
export type SlotId = (typeof SLOT_IDS)[number];

export const STATUS_IDS = ['new', 'confirmed', 'assigned', 'in_progress', 'completed', 'cancelled'] as const;
export type StatusId = (typeof STATUS_IDS)[number];

export const BOOKING_WINDOW_DAYS = 14;
export const MAX_SELF_SERVE_PANELS = 15;
export const MAX_PANELS = 200;
export const MAX_PHOTOS = 6;
export const MIN_PHOTOS = 2;
export const MAX_PHOTO_BYTES = 6 * 1024 * 1024;

export const ACTIVE_STATUSES: StatusId[] = ['new', 'confirmed', 'assigned', 'in_progress'];

export function isPackageId(value: unknown): value is PackageId {
  return typeof value === 'string' && (PACKAGE_IDS as readonly string[]).includes(value);
}
export function isAreaId(value: unknown): value is AreaId {
  return typeof value === 'string' && (AREA_IDS as readonly string[]).includes(value);
}
export function isRoofId(value: unknown): value is RoofId {
  return typeof value === 'string' && (ROOF_IDS as readonly string[]).includes(value);
}
export function isPaymentId(value: unknown): value is PaymentId {
  return typeof value === 'string' && (PAYMENT_IDS as readonly string[]).includes(value);
}
export function isSlotId(value: unknown): value is SlotId {
  return typeof value === 'string' && (SLOT_IDS as readonly string[]).includes(value);
}
