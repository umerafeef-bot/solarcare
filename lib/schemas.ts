import { z } from 'zod';
import {
  AREA_IDS,
  MAX_PANELS,
  PACKAGE_IDS,
  PAYMENT_IDS,
  ROOF_IDS,
  SLOT_IDS,
} from './constants';
import { isDateStr } from './dates';
import { normalizePhone } from './auth';

const phoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(30)
  .refine((v) => normalizePhone(v) !== null, { message: 'Enter a valid Pakistani mobile number.' });

const optionalEmail = z
  .string()
  .trim()
  .max(120)
  .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), { message: 'Enter a valid email or leave it blank.' });

const dateSchema = z.string().refine(isDateStr, { message: 'Choose a valid date.' });

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: phoneSchema,
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(8).max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(100),
});

export const bookingSchema = z.object({
  packageId: z.enum(PACKAGE_IDS),
  customerName: z.string().trim().min(2).max(80),
  phone: phoneSchema,
  area: z.enum(AREA_IDS),
  address: z.string().trim().max(200).optional().default(''),
  roof: z.enum(ROOF_IDS),
  panelCount: z.coerce.number().int().min(1).max(MAX_PANELS),
  preferredDate: dateSchema,
  timeSlot: z.enum(SLOT_IDS),
  paymentMethod: z.enum(PAYMENT_IDS),
  notes: z.string().trim().max(500).optional().default(''),
});

export const rescheduleSchema = z.object({
  preferredDate: dateSchema,
  timeSlot: z.enum(SLOT_IDS),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  area: z.enum(AREA_IDS),
  address: z.string().trim().max(200).optional().default(''),
  roof: z.enum(ROOF_IDS),
  panelCount: z.coerce.number().int().min(1).max(MAX_PANELS),
});

export const reviewSchema = z.object({
  bookingId: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1).max(5),
  body: z.string().trim().min(5).max(1200),
});

export const demoRequestSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: phoneSchema,
  area: z.enum(AREA_IDS),
  preferredDate: z.union([z.literal(''), dateSchema]).optional().default(''),
  message: z.string().trim().max(500).optional().default(''),
});

export const contractSchema = z.object({
  name: z.string().trim().min(2).max(80),
  organisation: z.string().trim().min(2).max(120),
  phone: phoneSchema,
  email: optionalEmail.optional().default(''),
  arraySize: z.coerce.number().int().min(1).max(100000),
  schedule: z.string().trim().min(1).max(120),
  message: z.string().trim().max(1000).optional().default(''),
});

export const waitlistSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: phoneSchema,
  city: z.enum(['wazirabad', 'gujrat', 'sialkot']),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: phoneSchema,
  message: z.string().trim().min(5).max(1200),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || 'form';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
