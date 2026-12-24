import { z } from 'zod';
import { STAGE_IDS, EVENT_TYPE_IDS, SOURCE_IDS } from '@placementpal/shared';

export const signupSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(8).max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

const eventSchema = z.object({
  id: z.string().min(1).max(60),
  type: z.enum(EVENT_TYPE_IDS),
  at: z.string().min(1), // ISO datetime
  done: z.boolean().optional().default(false),
  notes: z.string().max(500).optional().default(''),
});

const offerSchema = z
  .object({
    ctc: z.number().min(0).max(100_00_00_000).optional(),
    variable: z.number().min(0).optional(),
    joiningBonus: z.number().min(0).optional(),
    basicPct: z.number().min(0).max(100).optional(),
    pfMode: z.enum(['capped', 'full', 'none']).optional(),
    gratuityInCtc: z.boolean().optional(),
    professionalTax: z.number().min(0).optional(),
  })
  .nullable()
  .optional();

const stageHistoryEntry = z.object({
  stage: z.enum(STAGE_IDS),
  at: z.string().min(1),
});

export const applicationCreateSchema = z.object({
  company: z.string().trim().min(1).max(150),
  role: z.string().trim().max(150).optional().default(''),
  source: z.enum(SOURCE_IDS).optional().default('campus'),
  stage: z.enum(STAGE_IDS).optional().default('wishlist'),
  ctcText: z.string().trim().max(50).optional().default(''),
  notes: z.string().max(2000).optional().default(''),
  offer: offerSchema,
  events: z.array(eventSchema).optional().default([]),
  stageHistory: z.array(stageHistoryEntry).optional().default([]),
});

export const applicationUpdateSchema = applicationCreateSchema.partial();

export const practiceEntrySchema = z.object({
  count: z.number().int().min(0).max(100),
  topics: z.array(z.string().max(40)).max(20).optional().default([]),
  notes: z.string().max(500).optional().default(''),
});
