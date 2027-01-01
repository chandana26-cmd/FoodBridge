import { z } from 'zod';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;
export const objectIdSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, 'Invalid MongoDB ID format');

const optionalObjectId = z
  .union([objectIdSchema, z.literal(''), z.null()])
  .optional()
  .transform((val) => (val && val.length === 24 ? val : null));

const isoDateString = z
  .string()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Must be a valid date/time');

// Allows empty string (optional) or valid Indian mobile number (+91 XXXXX XXXXX / 10 digits starting with 6-9)
const indianPhoneSchema = z
  .string()
  .trim()
  .max(30)
  .refine(
    (val) => !val || /^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/.test(val),
    'Phone must be a valid Indian mobile number (e.g. +91 98480 11223)'
  );

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(120),
    email: z.string().trim().toLowerCase().email('Valid email is required'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    role: z.enum(['donor', 'ngo']),
    donorType: z
      .enum([
        'individual',
        'restaurant',
        'hotel',
        'hostel',
        'event_organizer',
        'caterer',
        'other',
      ])
      .optional(),
    phone: indianPhoneSchema.optional().default(''),
    organizationName: z.string().trim().max(150).optional().default(''),
    address: z.string().trim().max(300).optional().default(''),
    city: z.string().trim().max(100).optional().default(''),
    area: z.string().trim().max(100).optional().default(''),
    registrationNumber: z.string().trim().max(100).optional().default(''),
    description: z.string().trim().max(600).optional().default(''),
    capacity: z.coerce.number().int().min(0).optional().default(0),
    documentUrls: z.array(z.string().trim().max(500)).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'ngo' && !data.registrationNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['registrationNumber'],
        message: 'NGO registration number is required for NGO signup',
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(6, 'Reset token is required').max(128),
  password: z.string().min(6, 'New password must be at least 6 characters long'),
});

export const resubmitVerificationSchema = z.object({
  organizationName: z.string().trim().max(150).optional(),
  registrationNumber: z.string().trim().min(1, 'Registration number is required').max(100),
  phone: indianPhoneSchema.optional(),
  address: z.string().trim().max(300).optional(),
  description: z.string().trim().max(600).optional().default(''),
  capacity: z.coerce.number().int().min(0).optional().default(0),
  documentUrls: z.array(z.string().trim().max(500)).optional().default([]),
});

export const eventSchema = z.object({
  title: z.string().trim().min(1, 'Event title is required').max(150),
  description: z.string().trim().max(1000).optional().default(''),
  eventDate: isoDateString,
  location: z.string().trim().min(1, 'Event location is required').max(200),
  expectedAttendees: z.coerce.number().int().min(0).optional().default(0),
});

export const donationCreateSchema = z.object({
  // Optional! Any donor can post surplus food without linking an event.
  eventId: optionalObjectId,
  foodName: z.string().trim().min(1, 'Food name is required').max(150),
  description: z.string().trim().max(1000).optional().default(''),
  foodType: z.enum(['vegetarian', 'non-vegetarian', 'vegan', 'mixed']),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  unit: z.string().trim().max(40).optional().default('servings'),
  imageUrl: z.string().trim().max(500).optional().default(''),
  preparedAt: isoDateString,
  pickupDeadline: isoDateString,
  location: z.string().trim().min(1, 'Pickup location is required').max(200),
  city: z.string().trim().max(100).optional().default(''),
  area: z.string().trim().max(100).optional().default(''),
  pickupInstructions: z.string().trim().max(500).optional().default(''),
  // Support both flat fields (convenient for forms) and nested foodSafety fields
  storageInstructions: z.string().trim().max(300).optional().default(''),
  allergens: z.string().trim().max(300).optional().default('None specified'),
  bestBefore: isoDateString.optional().nullable(),
  handlingNotes: z.string().trim().max(400).optional().default(''),
  donorConfirmedFresh: z.boolean().optional().default(true),
});

export const donationUpdateSchema = donationCreateSchema.partial();

export const createRequestSchema = z.object({
  donationId: objectIdSchema,
  requestedQuantity: z.coerce.number().int().min(1, 'Requested quantity must be at least 1'),
  note: z.string().trim().max(500).optional().default(''),
});

export const reasonSchema = z.object({
  reason: z.string().trim().max(400).optional().default(''),
});

export const schedulePickupSchema = z.object({
  requestId: objectIdSchema,
  scheduledPickupTime: isoDateString,
  pickupLocation: z.string().trim().max(200).optional(),
  contactName: z.string().trim().max(120).optional().default(''),
  contactPhone: indianPhoneSchema.optional().default(''),
  vehicleInfo: z.string().trim().max(150).optional().default(''),
});

export const confirmDistributionSchema = z.object({
  beneficiariesCount: z.coerce.number().int().min(0).optional().default(0),
  distributionNotes: z.string().trim().max(500).optional().default(''),
});

export const verifyNgoSchema = z
  .object({
    action: z.enum(['approve', 'reject']),
    rejectionReason: z.string().trim().max(400).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'reject' && !data.rejectionReason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rejectionReason'],
        message: 'A rejection reason is required when rejecting an NGO',
      });
    }
  });
