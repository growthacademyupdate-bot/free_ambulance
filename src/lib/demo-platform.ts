import { useEffect, useState } from "react";
import { z } from "zod";
import {
  DEFAULT_DEMO_SETTINGS,
  bookingSchema,
  hospitalSchema,
  statusAmbulanceSchema,
  storeSchema,
  type DemoAmbulance,
  type DemoBooking,
  type DemoHospital,
  type DemoHospitalApplication,
  type DemoPayment,
  type DemoSettings,
  type DemoStore,
  type DemoTripStatus,
  type DemoWalletTransaction,
} from "@/lib/demo-platform.schema";
import { calculateDemoCommissions, commissionPercentagesAreValid } from "@/lib/demo-finance";
import {
  DEMO_AMBULANCES,
  DEMO_BOOKINGS,
  DEMO_DRIVERS,
  DEMO_HOSPITALS,
  DEMO_INITIAL_STORE,
  DEMO_PATIENTS,
  DEMO_PAYMENTS,
  DEMO_PROVIDERS,
  DEMO_REFERRAL_PARTNERS,
  DEMO_WALLET_TRANSACTIONS,
} from "@/lib/demo-seed";

const STORAGE_KEY = "mediconnect-marketplace-demo-v1";

export {
  DEFAULT_DEMO_SETTINGS,
  DEMO_AMBULANCES,
  DEMO_BOOKINGS,
  DEMO_DRIVERS,
  DEMO_HOSPITALS,
  DEMO_INITIAL_STORE,
  DEMO_PATIENTS,
  DEMO_PAYMENTS,
  DEMO_PROVIDERS,
  DEMO_REFERRAL_PARTNERS,
  DEMO_WALLET_TRANSACTIONS,
};
export {
  calculateDemoCommissions,
  commissionPercentagesAreValid,
} from "@/lib/demo-finance";
export { registerDemoDriver, reviewDemoDriver } from "@/lib/demo-drivers";
export type {
  DemoAmbulance,
  DemoBooking,
  DemoDriver,
  DemoHospital,
  DemoHospitalApplication,
  DemoPatient,
  DemoPayment,
  DemoProvider,
  DemoReferralPartner,
  DemoSettings,
  DemoStore,
  DemoTripStatus,
  DemoWallet,
  DemoWalletTransaction,
} from "@/lib/demo-platform.schema";

export const DEMO_TRIP_STEPS: DemoTripStatus[] = [
  "driver_assigned",
  "driver_reached",
  "patient_picked_up",
  "reached_hospital",
  "completed",
];

const legacyStoreSchema = z.object({
  hospitals: z.array(hospitalSchema),
  ambulances: z.array(statusAmbulanceSchema),
  bookings: z.array(bookingSchema),
});

function mergeById<T extends { id: string }>(saved: T[], seed: T[]) {
  const existingIds = new Set(saved.map((record) => record.id));
  return [...saved, ...seed.filter((record) => !existingIds.has(record.id))];
}

function mergeDemoData(saved: DemoStore): DemoStore {
  const bookings = mergeById(saved.bookings, DEMO_INITIAL_STORE.bookings);
  const drivers = mergeById(saved.drivers, DEMO_INITIAL_STORE.drivers);
  const assignedDriverIds = new Set(
    bookings
      .filter((booking) => booking.status === "approved" && booking.tripStatus !== "completed")
      .map((booking) => booking.driverId)
      .filter((driverId): driverId is string => Boolean(driverId)),
  );
  return {
    ...DEMO_INITIAL_STORE,
    ...saved,
    hospitals: mergeById(saved.hospitals, DEMO_INITIAL_STORE.hospitals),
    ambulances: mergeById(saved.ambulances, DEMO_INITIAL_STORE.ambulances),
    bookings,
    providers: mergeById(saved.providers, DEMO_INITIAL_STORE.providers),
    drivers: drivers.map((driver) => ({
      ...driver,
      available: driver.status === "verified" && !assignedDriverIds.has(driver.id),
    })),
    patients: mergeById(saved.patients, DEMO_INITIAL_STORE.patients),
    referralPartners: mergeById(saved.referralPartners, DEMO_INITIAL_STORE.referralPartners),
    hospitalApplications: mergeById(saved.hospitalApplications, DEMO_INITIAL_STORE.hospitalApplications),
    payments: mergeById(saved.payments, DEMO_INITIAL_STORE.payments),
    wallets: mergeById(saved.wallets, DEMO_INITIAL_STORE.wallets),
    walletTransactions: mergeById(saved.walletTransactions, DEMO_INITIAL_STORE.walletTransactions),
    settings: {
      ...DEMO_INITIAL_STORE.settings,
      ...saved.settings,
      commissionPercentages: {
        ...DEMO_INITIAL_STORE.settings.commissionPercentages,
        ...saved.settings.commissionPercentages,
      },
      pricing: {
        ...DEMO_INITIAL_STORE.settings.pricing,
        ...saved.settings.pricing,
      },
    },
  };
}

export function loadDemoStore(): DemoStore {
  if (typeof window === "undefined") return DEMO_INITIAL_STORE;
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return DEMO_INITIAL_STORE;
  const savedData: unknown = JSON.parse(saved);
  const parsed = storeSchema.safeParse(savedData);
  if (parsed.success) {
    const rawStore = z.record(z.string(), z.unknown()).safeParse(savedData);
    const rawAmbulances = rawStore.success && Array.isArray(rawStore.data["ambulances"])
      ? rawStore.data["ambulances"]
      : [];
    const rawById = new Map<string, unknown>();
    for (const rawAmbulance of rawAmbulances) {
      const rawRecord = z.record(z.string(), z.unknown()).safeParse(rawAmbulance);
      if (rawRecord.success && typeof rawRecord.data["id"] === "string") {
        rawById.set(rawRecord.data["id"], rawAmbulance);
      }
    }
    return mergeDemoData({
      ...parsed.data,
      ambulances: parsed.data.ambulances.map((ambulance) => {
        const rawAmbulance = rawById.get(ambulance.id);
        const rawRecord = z.record(z.string(), z.unknown()).safeParse(rawAmbulance);
        if (rawRecord.success && !("verificationStatus" in rawRecord.data)) {
          const seeded = DEMO_INITIAL_STORE.ambulances.find((item) => item.id === ambulance.id);
          if (seeded) return { ...ambulance, verificationStatus: seeded.verificationStatus };
        }
        return ambulance;
      }),
    });
  }

  const legacy = legacyStoreSchema.safeParse(savedData);
  if (!legacy.success) return DEMO_INITIAL_STORE;
  return mergeDemoData({
    ...DEMO_INITIAL_STORE,
    ...legacy.data,
    ambulances: legacy.data.ambulances.map(({ status, ...ambulance }) => ({
      ...ambulance,
      providerId: DEMO_PROVIDERS.find((provider) => provider.name === ambulance.provider)?.id
        ?? "provider-demo-01",
      available: status === "available",
      verificationStatus: "verified",
      documentsSubmitted: true,
    })),
  });
}

export function saveDemoStore(store: DemoStore) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }
}

export function useDemoStore() {
  const [store, setStore] = useState<DemoStore>(DEMO_INITIAL_STORE);

  useEffect(() => {
    try {
      setStore(loadDemoStore());
    } catch (error) {
      console.error("Could not load MediConnect demo data.", error);
    }
  }, []);

  function updateStore(update: (current: DemoStore) => DemoStore) {
    const next = update(store);
    setStore(next);
    saveDemoStore(next);
  }

  return [store, updateStore] as const;
}

export function calculateDemoFare(
  category: DemoAmbulance["category"],
  distanceKm: number,
  settings: DemoSettings = DEFAULT_DEMO_SETTINGS,
) {
  const pricing = settings.pricing[category];
  const distance = Number.isFinite(distanceKm) ? Math.max(distanceKm, 0) : 0;
  return Math.round(Math.max(pricing.minimumFare, pricing.baseFare + distance * pricing.perKm));
}

function applyWalletTransaction(
  store: DemoStore,
  transaction: Omit<DemoWalletTransaction, "id"> & { id?: string },
) {
  const wallet = store.wallets.find((item) => item.ownerId === transaction.ownerId);
  const amountDelta = transaction.type === "credit" ? transaction.amount : -transaction.amount;
  const nextWallets = wallet
    ? store.wallets.map((item) => item.ownerId === transaction.ownerId
      ? { ...item, balance: item.balance + amountDelta }
      : item)
    : [...store.wallets, {
        id: `wallet-${transaction.ownerId}`,
        ownerId: transaction.ownerId,
        ownerType: transaction.ownerType,
        balance: amountDelta,
      }];
  const id = transaction.id ?? `wallet-txn-demo-${store.walletTransactions.length + 1}`;
  return {
    ...store,
    wallets: nextWallets,
    walletTransactions: [...store.walletTransactions, { ...transaction, id }],
  };
}

export function createDemoHospitalApplication(
  store: DemoStore,
  details: Omit<DemoHospitalApplication, "id" | "feePaid" | "paymentId" | "status" | "createdAt">,
  method: DemoPayment["method"],
): DemoStore {
  const sequence = store.hospitalApplications.length + 1;
  const id = `hospital-app-demo-${String(sequence).padStart(3, "0")}`;
  const paymentId = `payment-demo-hospital-${String(sequence).padStart(3, "0")}`;
  const createdAt = new Date().toISOString();
  const payment: DemoPayment = {
    id: paymentId,
    gatewayReference: `rzp_test_demo_hospital_${String(sequence).padStart(6, "0")}`,
    referenceId: id,
    bookingId: null,
    transactionType: "hospital_registration",
    amount: store.settings.hospitalRegistrationFee,
    method,
    status: "captured",
    reconciled: true,
    createdAt,
  };
  const application: DemoHospitalApplication = {
    ...details,
    id,
    feePaid: true,
    paymentId,
    status: "pending_approval",
    createdAt,
  };
  let nextStore: DemoStore = {
    ...store,
    hospitalApplications: [application, ...store.hospitalApplications],
    payments: [payment, ...store.payments],
  };
  nextStore = applyWalletTransaction(nextStore, {
    walletId: "wallet-platform-demo",
    ownerId: "platform-demo",
    ownerType: "platform",
    bookingId: null,
    referenceId: id,
    category: "hospital_registration",
    type: "credit",
    amount: payment.amount,
    description: `Hospital registration fee · ${id} · ${payment.gatewayReference}`,
    createdAt,
    id: `wallet-txn-${paymentId}`,
  });
  return nextStore;
}

export function reviewDemoHospitalApplication(
  store: DemoStore,
  applicationId: string,
  decision: "approved" | "rejected",
): DemoStore {
  const application = store.hospitalApplications.find((item) => item.id === applicationId);
  if (!application || !application.feePaid || application.status !== "pending_approval") return store;
  const hospital: DemoHospital = {
    id: application.id,
    name: application.name,
    area: application.address,
    city: application.city,
    state: application.state,
    phone: application.phone,
    beds: application.beds,
    specialties: application.specialties,
    status: decision,
  };
  return {
    ...store,
    hospitalApplications: store.hospitalApplications.map((item) =>
      item.id === applicationId ? { ...item, status: decision } : item),
    hospitals: decision === "approved" ? [hospital, ...store.hospitals] : store.hospitals,
  };
}

export function registerDemoAmbulance(
  store: DemoStore,
  details: Pick<DemoAmbulance, "providerId" | "provider" | "model" | "registration" | "category" | "city">,
  documentsSubmitted: boolean,
): DemoStore {
  if (!documentsSubmitted) throw new Error("Submit the demo vehicle documents before registering.");
  const provider = store.providers.find((item) => item.id === details.providerId);
  if (!provider || provider.status !== "approved") {
    throw new Error("Only approved demo providers can register ambulances.");
  }
  const sequence = store.ambulances.length + 1;
  const ambulance: DemoAmbulance = {
    ...details,
    provider: provider.name,
    id: `ambulance-demo-${String(sequence).padStart(3, "0")}`,
    latitude: 17.4425,
    longitude: 78.3915,
    etaMinutes: 15,
    estimatedFare: calculateDemoFare(details.category, 12, store.settings),
    available: false,
    verificationStatus: "pending",
    documentsSubmitted: true,
  };
  return { ...store, ambulances: [ambulance, ...store.ambulances] };
}

export function reviewDemoAmbulance(
  store: DemoStore,
  ambulanceId: string,
  decision: "verified" | "rejected",
): DemoStore {
  const ambulance = store.ambulances.find((item) => item.id === ambulanceId);
  if (!ambulance || ambulance.verificationStatus !== "pending"
    || (decision === "verified" && !ambulance.documentsSubmitted)) return store;
  return {
    ...store,
    ambulances: store.ambulances.map((ambulance) =>
      ambulance.id === ambulanceId && ambulance.verificationStatus === "pending"
        ? {
            ...ambulance,
            verificationStatus: decision,
            available: decision === "verified",
          }
        : ambulance),
  };
}

export function reviewDemoProvider(
  store: DemoStore,
  providerId: string,
  decision: "approved" | "rejected",
): DemoStore {
  const provider = store.providers.find((item) => item.id === providerId);
  if (!provider || provider.status !== "pending_approval") return store;
  return {
    ...store,
    providers: store.providers.map((item) =>
      item.id === providerId ? { ...item, status: decision } : item),
  };
}

export function assignDemoDriver(store: DemoStore, bookingId: string, driverId: string): DemoStore {
  const driver = store.drivers.find((item) => item.id === driverId);
  const booking = store.bookings.find((item) => item.id === bookingId);
  const ambulance = booking && store.ambulances.find((item) => item.id === booking.ambulanceId);
  if (!driver || !booking || !ambulance || driver.status !== "verified" || !driver.available
    || ambulance.verificationStatus !== "verified" || booking.status !== "approved") return store;
  return {
    ...store,
    bookings: store.bookings.map((item) =>
      item.id === bookingId ? { ...item, driverId, tripStatus: "driver_assigned" } : item),
    drivers: store.drivers.map((item) =>
      item.id === driverId ? { ...item, available: false } : item),
    ambulances: store.ambulances.map((item) =>
      item.id === ambulance.id ? { ...item, available: false } : item),
  };
}

export function simulateDemoBookingPayment(
  store: DemoStore,
  bookingId: string,
  method: DemoPayment["method"],
): DemoStore {
  const booking = store.bookings.find((item) => item.id === bookingId);
  if (!booking || booking.status !== "approved" || booking.paymentStatus === "paid") return store;
  const sequence = store.payments.length + 1;
  const payment: DemoPayment = {
    id: `payment-demo-${String(sequence).padStart(3, "0")}`,
    gatewayReference: `rzp_test_demo_${String(sequence).padStart(6, "0")}`,
    referenceId: booking.id,
    bookingId: booking.id,
    transactionType: "ambulance_booking",
    amount: booking.estimatedFare,
    method,
    status: "captured",
    reconciled: true,
    createdAt: new Date().toISOString(),
  };
  let nextStore: DemoStore = {
    ...store,
    bookings: store.bookings.map((item) =>
      item.id === bookingId ? { ...item, paymentStatus: "paid", paymentMethod: method } : item),
    payments: [payment, ...store.payments],
  };
  nextStore = applyWalletTransaction(nextStore, {
    walletId: "wallet-platform-demo",
    ownerId: "platform-demo",
    ownerType: "platform",
    bookingId: booking.id,
    referenceId: booking.id,
    category: "booking_payment",
    type: "credit",
    amount: payment.amount,
    description: `Razorpay demo capture · ${payment.gatewayReference}`,
    createdAt: payment.createdAt,
    id: `wallet-txn-${payment.id}-capture`,
  });
  return nextStore;
}

function settleDemoBooking(store: DemoStore, booking: DemoBooking): DemoStore {
  if (booking.status !== "approved" || booking.paymentStatus !== "paid"
    || booking.tripStatus !== "completed" || !booking.driverId
    || store.walletTransactions.some((item) => item.category === "commission" && item.bookingId === booking.id)) {
    return store;
  }
  const ambulance = store.ambulances.find((item) => item.id === booking.ambulanceId);
  const amounts = calculateDemoCommissions(
    booking.estimatedFare,
    Boolean(booking.referralPartnerId),
    store.settings,
  );
  const recipients = [
    { type: "provider" as const, id: ambulance?.providerId, amount: amounts.provider },
    { type: "driver" as const, id: booking.driverId, amount: amounts.driver },
    { type: "hospital" as const, id: booking.hospitalId, amount: amounts.hospital },
    ...(booking.referralPartnerId
      ? [{ type: "referral" as const, id: booking.referralPartnerId, amount: amounts.referral }]
      : []),
  ];
  let nextStore = store;
  const createdAt = new Date().toISOString();
  for (const recipient of recipients) {
    if (!recipient.id || recipient.amount <= 0) continue;
    nextStore = applyWalletTransaction(nextStore, {
      walletId: `wallet-${recipient.id}`,
      ownerId: recipient.id,
      ownerType: recipient.type,
      bookingId: booking.id,
      referenceId: booking.id,
      category: "commission",
      type: "credit",
      amount: recipient.amount,
      description: `${recipient.type} commission for completed booking ${booking.id}`,
      createdAt,
      id: `wallet-txn-${booking.id}-${recipient.type}`,
    });
  }
  const platformDebit = recipients.reduce((sum, recipient) => sum + recipient.amount, 0);
  if (platformDebit > 0) {
    nextStore = applyWalletTransaction(nextStore, {
      walletId: "wallet-platform-demo",
      ownerId: "platform-demo",
      ownerType: "platform",
      bookingId: booking.id,
      referenceId: booking.id,
      category: "commission",
      type: "debit",
      amount: platformDebit,
      description: `Commission settlement for ${booking.id}`,
      createdAt,
      id: `wallet-txn-${booking.id}-platform`,
    });
  }
  return nextStore;
}

export function advanceDemoTrip(store: DemoStore, bookingId: string): DemoStore {
  const booking = store.bookings.find((item) => item.id === bookingId);
  if (!booking || booking.status !== "approved" || booking.paymentStatus !== "paid"
    || !booking.driverId || booking.tripStatus === "not_started") return store;
  const currentIndex = DEMO_TRIP_STEPS.indexOf(booking.tripStatus);
  const nextStatus = DEMO_TRIP_STEPS[Math.min(currentIndex + 1, DEMO_TRIP_STEPS.length - 1)];
  if (!nextStatus || nextStatus === booking.tripStatus) return store;
  let nextStore: DemoStore = {
    ...store,
    bookings: store.bookings.map((item) =>
      item.id === bookingId ? { ...item, tripStatus: nextStatus } : item),
  };
  if (nextStatus === "completed") {
    const completedBooking = nextStore.bookings.find((item) => item.id === bookingId);
    if (completedBooking) nextStore = settleDemoBooking(nextStore, completedBooking);
    nextStore = {
      ...nextStore,
      drivers: nextStore.drivers.map((driver) =>
        driver.id === booking.driverId ? { ...driver, available: true } : driver),
      ambulances: nextStore.ambulances.map((ambulance) =>
        ambulance.id === booking.ambulanceId && ambulance.verificationStatus === "verified"
          ? { ...ambulance, available: true }
          : ambulance),
    };
  }
  return nextStore;
}

export function updateDemoSettings(store: DemoStore, percentages: DemoSettings["commissionPercentages"]) {
  if (!commissionPercentagesAreValid(percentages)) {
    throw new Error("Commission percentages must be between 0 and 100 and add up to 100.");
  }
  return {
    ...store,
    settings: { ...store.settings, commissionPercentages: percentages },
  };
}

export function makeDemoBooking({
  pickup,
  hospitalName,
  hospitalId,
  ambulance,
  patientName = "Demo patient",
  patientId,
  referralPartnerId = null,
}: {
  pickup: string;
  hospitalName: string;
  hospitalId?: string;
  ambulance: DemoAmbulance;
  patientName?: string;
  patientId?: string;
  referralPartnerId?: string | null;
}): DemoBooking {
  if (ambulance.verificationStatus !== "verified" || !ambulance.available) {
    throw new Error("Only verified, available demo ambulances can receive bookings.");
  }
  return {
    id: `booking-demo-${Date.now()}`,
    pickup,
    hospitalName,
    ...(hospitalId ? { hospitalId } : {}),
    ambulanceId: ambulance.id,
    ambulanceModel: ambulance.model,
    patientName,
    ...(patientId ? { patientId } : {}),
    driverId: null,
    referralPartnerId,
    category: ambulance.category,
    estimatedFare: ambulance.estimatedFare,
    etaMinutes: ambulance.etaMinutes,
    createdAt: new Date().toISOString(),
    status: "pending_approval",
    paymentStatus: "unpaid",
    paymentMethod: null,
    tripStatus: "not_started",
  };
}

export function nextDemoTripStatus(current: DemoTripStatus): DemoTripStatus {
  const index = DEMO_TRIP_STEPS.indexOf(current);
  return DEMO_TRIP_STEPS[Math.min(index + 1, DEMO_TRIP_STEPS.length - 1)] ?? current;
}
