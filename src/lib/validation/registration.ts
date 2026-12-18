import { z } from "zod";
import { eventConfig } from "@/config/event.config";

const emailSchema = z.email();

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || undefined);

export const registrationBaseSchema = z
  .object({
    fullName: z.string().trim().min(2, "Please enter your full name.").max(80, "Name is too long."),
    email: z
      .string()
      .trim()
      .min(3, "Please enter your email.")
      .max(254, "Email is too long.")
      .refine((value) => emailSchema.safeParse(value).success, "Enter a valid email address.")
      .transform((value) => value.toLowerCase()),
    phone: z
      .string()
      .trim()
      .min(8, "Enter a valid phone number.")
      .max(24, "Phone number is too long.")
      .refine(isValidPhone, "Enter a valid phone number."),
    dob: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use your date of birth.")
      .refine(isRealDate, "Enter a valid date of birth."),
    occupation: z
      .string()
      .trim()
      .min(1, "Choose the option that fits you best.")
      .max(40)
      .refine(
        (value) => eventConfig.registration.occupations.some((item) => item.value === value),
        "Choose an option from the list.",
      ),
    guardianName: optionalText(80),
    guardianPhone: optionalText(24),
    guardianConsent: z.boolean().optional(),
  })
  .strict();

export type RegistrationPayload = z.output<typeof registrationBaseSchema>;
export type RegistrationInput = z.input<typeof registrationBaseSchema>;

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  const digits = normalizePhone(trimmed);
  return /^\+?[0-9\s().-]+$/.test(trimmed) && digits.length >= 8 && digits.length <= 15;
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function calculateAge(dob: string, referenceDate: Date): number {
  if (!isRealDate(dob)) return Number.NaN;
  const birth = new Date(`${dob}T00:00:00.000Z`);
  let age = referenceDate.getUTCFullYear() - birth.getUTCFullYear();
  const monthDelta = referenceDate.getUTCMonth() - birth.getUTCMonth();
  if (monthDelta < 0 || (monthDelta === 0 && referenceDate.getUTCDate() < birth.getUTCDate())) age -= 1;
  return age;
}

export function getAgeReferenceDate(): Date {
  return eventConfig.date.iso ? new Date(eventConfig.date.iso) : new Date();
}

export function createRegistrationSchema(referenceDate: Date = getAgeReferenceDate()) {
  return registrationBaseSchema.superRefine((data, context) => {
    const age = calculateAge(data.dob, referenceDate);
    const { min, max } = eventConfig.ageRange;

    if (!Number.isFinite(age) || data.dob > referenceDate.toISOString().slice(0, 10)) {
      context.addIssue({ code: "custom", path: ["dob"], message: "Date of birth cannot be in the future." });
      return;
    }

    if (age < min || age > max) {
      context.addIssue({
        code: "custom",
        path: ["dob"],
        message: `UNFOLD is for ages ${min}–${max}. You’re outside this age range, but we’d still love to meet you at a future edition.`,
      });
      return;
    }

    if (age < 18) {
      if (!data.guardianName || data.guardianName.length < 2) {
        context.addIssue({
          code: "custom",
          path: ["guardianName"],
          message: "Guardian name is required for participants under 18.",
        });
      }
      if (!data.guardianPhone || !isValidPhone(data.guardianPhone)) {
        context.addIssue({
          code: "custom",
          path: ["guardianPhone"],
          message: "A valid guardian phone number is required.",
        });
      }
      if (data.guardianConsent !== true) {
        context.addIssue({
          code: "custom",
          path: ["guardianConsent"],
          message: "Guardian consent is required for participants under 18.",
        });
      }
    }
  });
}

export const registrationSchema = createRegistrationSchema();

export function validateRegistration(value: unknown, referenceDate?: Date) {
  return createRegistrationSchema(referenceDate).safeParse(value);
}

export function getRegistrationAge(dob: string): number {
  return calculateAge(dob, getAgeReferenceDate());
}
