import { describe, expect, it } from "vitest";
import {
  calculateAge,
  normalizePhone,
  validateRegistration,
} from "@/lib/validation/registration";

const reference = new Date("2027-06-15T12:00:00Z");
const adult = {
  fullName: "Asha Verma",
  email: "ASHA@example.com",
  phone: "+91 98765 43210",
  dob: "1999-06-15",
  occupation: "designer",
  guardianConsent: false,
};

describe("registration validation", () => {
  it("normalizes email and accepts an adult", () => {
    const result = validateRegistration(adult, reference);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe("asha@example.com");
  });

  it("enforces the inclusive 16–35 age range", () => {
    expect(calculateAge("2011-06-15", reference)).toBe(16);
    expect(calculateAge("1992-06-15", reference)).toBe(35);
    expect(validateRegistration({ ...adult, dob: "2012-06-15" }, reference).success).toBe(false);
    expect(validateRegistration({ ...adult, dob: "1991-06-15" }, reference).success).toBe(false);
    expect(validateRegistration({ ...adult, dob: "1992-06-15" }, reference).success).toBe(true);
  });

  it("requires all guardian fields for a 16-year-old", () => {
    const minor = { ...adult, dob: "2011-06-15" };
    const missing = validateRegistration(minor, reference);
    expect(missing.success).toBe(false);
    if (!missing.success) {
      const paths = missing.error.issues.map((issue) => issue.path[0]);
      expect(paths).toEqual(expect.arrayContaining(["guardianName", "guardianPhone", "guardianConsent"]));
    }

    const valid = validateRegistration(
      {
        ...minor,
        guardianName: "Guardian Name",
        guardianPhone: "9876543210",
        guardianConsent: true,
      },
      reference,
    );
    expect(valid.success).toBe(true);
  });

  it("accepts a 17-year-old only with consent", () => {
    const minor = {
      ...adult,
      dob: "2010-06-15",
      guardianName: "Guardian Name",
      guardianPhone: "+91 98765 43210",
      guardianConsent: true,
    };
    expect(validateRegistration(minor, reference).success).toBe(true);
    expect(validateRegistration({ ...minor, guardianConsent: false }, reference).success).toBe(false);
  });

  it("rejects future and impossible dates", () => {
    expect(validateRegistration({ ...adult, dob: "2099-01-01" }, reference).success).toBe(false);
    expect(validateRegistration({ ...adult, dob: "2000-02-30" }, reference).success).toBe(false);
  });

  it("rejects invalid contact details, occupations and client-supplied amounts", () => {
    expect(validateRegistration({ ...adult, email: "not-an-email" }, reference).success).toBe(false);
    expect(validateRegistration({ ...adult, phone: "123" }, reference).success).toBe(false);
    expect(validateRegistration({ ...adult, occupation: "admin" }, reference).success).toBe(false);
    expect(validateRegistration({ ...adult, amountInPaise: 1 }, reference).success).toBe(false);
  });

  it("normalizes Indian phone numbers for duplicate protection", () => {
    expect(normalizePhone("98765 43210")).toBe("919876543210");
    expect(normalizePhone("+91 98765 43210")).toBe("919876543210");
  });
});
