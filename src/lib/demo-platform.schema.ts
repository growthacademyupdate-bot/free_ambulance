import { z } from "zod";

export const DEFAULT_DEMO_SETTINGS = {
  hospitalRegistrationFee: 5000,
  commissionPercentages: { platform: 10, provider: 60, driver: 20, hospital: 5, referral: 5 },
  pricing: {
    basic: { baseFare: 600, perKm: 30, minimumFare: 1100 },
    bls: { baseFare: 800, perKm: 40, minimumFare: 1450 },
    als: { baseFare: 1200, perKm: 60, minimumFare: 2100 },
    icu: { baseFare: 2000, perKm: 100, minimumFare: 3400 },
    neonatal: { baseFare: 2200, perKm: 100, minimumFare: 3750 },
    cardiac: { baseFare: 1900, perKm: 85, minimumFare: 3100 },
  },
};

export const hospitalSchema = z.object({
  id: z.string(),
  name: z.string(),
  area: z.string(),
  city: z.string(),
  state: z.string(),
  phone: z.string(),
  beds: z.number(),
  specialties: z.array(z.string()),
  status: z.enum(["pending_approval", "approved", "rejected"]).default("approved"),
});

export const ambulanceSchema = z.object({
  id: z.string(),
  providerId: z.string().default("provider-demo-01"),
  provider: z.string(),
  model: z.string(),
  registration: z.string(),
  category: z.enum(["basic", "bls", "als", "icu", "neonatal", "cardiac"]),
  city: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  etaMinutes: z.number(),
  estimatedFare: z.number(),
  available: z.boolean(),
  verificationStatus: z.enum(["pending", "verified", "rejected"]).default("verified"),
  documentsSubmitted: z.boolean().default(true),
});

export const statusAmbulanceSchema = z.object({
  id: z.string(),
  provider: z.string(),
  model: z.string(),
  registration: z.string(),
  category: z.enum(["basic", "bls", "als", "icu", "neonatal", "cardiac"]),
  city: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  etaMinutes: z.number(),
  estimatedFare: z.number(),
  status: z.enum(["available", "on_trip", "out_of_service"]),
});

export const providerSchema = z.object({
  id: z.string(),
  name: z.string(),
  contactPerson: z.string(),
  email: z.string(),
  phone: z.string(),
  city: z.string(),
  status: z.enum(["pending_approval", "approved", "rejected"]),
});

export const driverSchema = z.object({
  id: z.string(),
  providerId: z.string(),
  fullName: z.string(),
  email: z.string(),
  phone: z.string(),
  licenseNumber: z.string(),
  status: z.enum(["pending", "verified", "rejected"]),
  available: z.boolean(),
  documentsSubmitted: z.boolean().default(true),
});

export const patientSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string(),
  phone: z.string(),
  city: z.string(),
});

export const referralPartnerSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  city: z.string(),
  referralCode: z.string(),
  status: z.enum(["active", "pending_approval", "suspended"]),
});

export const bookingSchema = z.object({
  id: z.string(),
  pickup: z.string(),
  hospitalName: z.string(),
  hospitalId: z.string().optional(),
  ambulanceId: z.string(),
  ambulanceModel: z.string(),
  patientId: z.string().optional(),
  patientName: z.string().default("Demo patient"),
  driverId: z.string().nullable().default(null),
  referralPartnerId: z.string().nullable().default(null),
  category: z.enum(["basic", "bls", "als", "icu", "neonatal", "cardiac"]),
  estimatedFare: z.number(),
  etaMinutes: z.number(),
  createdAt: z.string(),
  status: z.enum(["pending_approval", "approved", "rejected"]),
  paymentStatus: z.enum(["unpaid", "paid"]).default("unpaid"),
  paymentMethod: z.enum(["upi", "card", "netbanking"]).nullable().default(null),
  tripStatus: z.enum([
    "not_started",
    "driver_assigned",
    "driver_reached",
    "patient_picked_up",
    "reached_hospital",
    "completed",
  ]).default("not_started"),
});

export const hospitalApplicationSchema = z.object({
  id: z.string(),
  name: z.string(),
  adminName: z.string(),
  email: z.string(),
  phone: z.string(),
  address: z.string(),
  city: z.string(),
  state: z.string(),
  beds: z.number(),
  specialties: z.array(z.string()),
  feePaid: z.boolean(),
  paymentId: z.string(),
  status: z.enum(["pending_approval", "approved", "rejected"]),
  createdAt: z.string(),
});

export const paymentSchema = z.object({
  id: z.string(),
  gatewayReference: z.string(),
  referenceId: z.string(),
  bookingId: z.string().nullable(),
  transactionType: z.enum(["ambulance_booking", "hospital_registration"]),
  amount: z.number(),
  method: z.enum(["upi", "card", "netbanking"]),
  status: z.enum(["captured", "pending", "failed", "refunded"]),
  reconciled: z.boolean(),
  createdAt: z.string(),
});

export const walletSchema = z.object({
  id: z.string(),
  ownerId: z.string(),
  ownerType: z.enum(["platform", "hospital", "provider", "driver", "patient", "referral"]),
  balance: z.number(),
});

export const walletTransactionSchema = z.object({
  id: z.string(),
  walletId: z.string(),
  ownerId: z.string(),
  ownerType: z.enum(["platform", "hospital", "provider", "driver", "patient", "referral"]),
  bookingId: z.string().nullable(),
  referenceId: z.string(),
  category: z.enum(["booking_payment", "commission", "hospital_registration", "opening_balance"]),
  type: z.enum(["credit", "debit"]),
  amount: z.number(),
  description: z.string(),
  createdAt: z.string(),
});

export const settingsSchema = z.object({
  hospitalRegistrationFee: z.number().default(DEFAULT_DEMO_SETTINGS.hospitalRegistrationFee),
  commissionPercentages: z.object({
    platform: z.number(),
    provider: z.number(),
    driver: z.number(),
    hospital: z.number(),
    referral: z.number(),
  }).default(DEFAULT_DEMO_SETTINGS.commissionPercentages),
  pricing: z.object({
    basic: z.object({ baseFare: z.number(), perKm: z.number(), minimumFare: z.number() }),
    bls: z.object({ baseFare: z.number(), perKm: z.number(), minimumFare: z.number() }),
    als: z.object({ baseFare: z.number(), perKm: z.number(), minimumFare: z.number() }),
    icu: z.object({ baseFare: z.number(), perKm: z.number(), minimumFare: z.number() }),
    neonatal: z.object({ baseFare: z.number(), perKm: z.number(), minimumFare: z.number() }),
    cardiac: z.object({ baseFare: z.number(), perKm: z.number(), minimumFare: z.number() }),
  }).default(DEFAULT_DEMO_SETTINGS.pricing),
});

export const storeSchema = z.object({
  hospitals: z.array(hospitalSchema).default([]),
  ambulances: z.array(ambulanceSchema).default([]),
  bookings: z.array(bookingSchema).default([]),
  providers: z.array(providerSchema).default([]),
  drivers: z.array(driverSchema).default([]),
  patients: z.array(patientSchema).default([]),
  referralPartners: z.array(referralPartnerSchema).default([]),
  hospitalApplications: z.array(hospitalApplicationSchema).default([]),
  payments: z.array(paymentSchema).default([]),
  wallets: z.array(walletSchema).default([]),
  walletTransactions: z.array(walletTransactionSchema).default([]),
  settings: settingsSchema.default(DEFAULT_DEMO_SETTINGS),
});

export type DemoHospital = z.infer<typeof hospitalSchema>;
export type DemoAmbulance = z.infer<typeof ambulanceSchema>;
export type DemoProvider = z.infer<typeof providerSchema>;
export type DemoDriver = z.infer<typeof driverSchema>;
export type DemoPatient = z.infer<typeof patientSchema>;
export type DemoReferralPartner = z.infer<typeof referralPartnerSchema>;
export type DemoBooking = z.infer<typeof bookingSchema>;
export type DemoTripStatus = DemoBooking["tripStatus"];
export type DemoHospitalApplication = z.infer<typeof hospitalApplicationSchema>;
export type DemoPayment = z.infer<typeof paymentSchema>;
export type DemoWallet = z.infer<typeof walletSchema>;
export type DemoWalletTransaction = z.infer<typeof walletTransactionSchema>;
export type DemoSettings = z.infer<typeof settingsSchema>;
export type DemoStore = z.infer<typeof storeSchema>;
