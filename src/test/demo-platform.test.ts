import { afterEach, describe, expect, it } from "vitest";
import {
  assignDemoDriver,
  advanceDemoTrip,
  createDemoHospitalApplication,
  loadDemoStore,
  makeDemoBooking,
  registerDemoAmbulance,
  registerDemoDriver,
  reviewDemoAmbulance,
  reviewDemoDriver,
  reviewDemoHospitalApplication,
  reviewDemoProvider,
  simulateDemoBookingPayment,
  type DemoBooking,
} from "@/lib/demo-platform";
import { calculateDemoCommissions, commissionPercentagesAreValid } from "@/lib/demo-finance";
import {
  authenticateDemoLogin,
  DEMO_DASHBOARD_OPTIONS,
  DEMO_LOGINS,
} from "@/lib/demo-logins";
import { DEMO_INITIAL_STORE } from "@/lib/demo-seed";

afterEach(() => {
  window.localStorage.removeItem("mediconnect-marketplace-demo-v1");
});

describe("demo platform workflows", () => {
  it("provides a prefillable login for every demo dashboard", () => {
    expect(DEMO_DASHBOARD_OPTIONS).toHaveLength(6);
    for (const login of DEMO_LOGINS) {
      expect(authenticateDemoLogin(login.username, login.password)?.role).toBe(login.role);
    }
    expect(authenticateDemoLogin("wrong@example.test", "wrong")).toBeUndefined();
  });

  it("seeds the requested demo directory and operational records", () => {
    expect(DEMO_INITIAL_STORE.hospitals).toHaveLength(10);
    expect(DEMO_INITIAL_STORE.ambulances).toHaveLength(15);
    expect(DEMO_INITIAL_STORE.drivers).toHaveLength(20);
    expect(DEMO_INITIAL_STORE.patients).toHaveLength(50);
    expect(DEMO_INITIAL_STORE.bookings).toHaveLength(30);
    expect(DEMO_INITIAL_STORE.referralPartners.length).toBeGreaterThan(0);
    expect(DEMO_INITIAL_STORE.wallets.length).toBeGreaterThan(0);
    expect(DEMO_INITIAL_STORE.payments.length).toBeGreaterThan(0);
  });

  it("provides example records for each role dashboard", () => {
    const patient = DEMO_INITIAL_STORE.patients[0];
    const hospital = DEMO_INITIAL_STORE.hospitals[0];
    const provider = DEMO_INITIAL_STORE.providers[0];
    const driver = DEMO_INITIAL_STORE.drivers.find((item) => item.status === "verified");
    const activeTripDriver = DEMO_INITIAL_STORE.drivers.find((item) =>
      DEMO_INITIAL_STORE.bookings.some((booking) =>
        booking.driverId === item.id && booking.status === "approved" &&
        booking.paymentStatus === "paid" && booking.tripStatus !== "completed"));
    const referralPartner = DEMO_INITIAL_STORE.referralPartners[0];
    if (!patient || !hospital || !provider || !driver || !activeTripDriver || !referralPartner) {
      throw new Error("A demo dashboard fixture is missing.");
    }

    expect(DEMO_INITIAL_STORE.bookings.some((item) => item.patientId === patient.id)).toBe(true);
    expect(DEMO_INITIAL_STORE.bookings.some((item) => item.hospitalId === hospital.id)).toBe(true);
    expect(DEMO_INITIAL_STORE.bookings.some((item) =>
      DEMO_INITIAL_STORE.ambulances.some((ambulance) =>
        ambulance.providerId === provider.id && ambulance.id === item.ambulanceId))).toBe(true);
    expect(DEMO_INITIAL_STORE.bookings.some((item) => item.driverId === driver.id)).toBe(true);
    expect(activeTripDriver.available).toBe(false);
    expect(DEMO_INITIAL_STORE.bookings.some((item) =>
      item.driverId === activeTripDriver.id && item.status === "approved" &&
      item.paymentStatus === "paid" && item.tripStatus !== "completed")).toBe(true);
    expect(DEMO_INITIAL_STORE.bookings.some((item) => item.referralPartnerId === referralPartner.id)).toBe(true);
    expect(DEMO_INITIAL_STORE.wallets.some((item) => item.ownerId === driver.id && item.balance > 0)).toBe(true);
  });

  it("records the hospital registration fee and requires admin approval", () => {
    const applicationStore = createDemoHospitalApplication(DEMO_INITIAL_STORE, {
      name: "Test Hospital",
      adminName: "Demo Admin",
      email: "hospital@example.test",
      phone: "+91 90000 00000",
      address: "Demo Road",
      city: "Hyderabad",
      state: "Telangana",
      beds: 25,
      specialties: ["Emergency"],
    }, "upi");
    const application = applicationStore.hospitalApplications[0];
    if (!application) throw new Error("Hospital application was not created.");

    expect(application.status).toBe("pending_approval");
    expect(application.feePaid).toBe(true);
    expect(applicationStore.payments[0]?.amount).toBe(5000);
    expect(applicationStore.payments[0]?.referenceId).toBe(application.id);
    expect(applicationStore.hospitals.some((hospital) => hospital.id === application.id)).toBe(false);

    const approvedStore = reviewDemoHospitalApplication(applicationStore, application.id, "approved");
    expect(approvedStore.hospitals[0]?.status).toBe("approved");
  });

  it("keeps new vehicles unavailable until documents and admin verification are complete", () => {
    const provider = DEMO_INITIAL_STORE.providers.find((item) => item.status === "approved");
    if (!provider) throw new Error("No approved provider demo fixture.");
    expect(() => registerDemoAmbulance(DEMO_INITIAL_STORE, {
      providerId: provider.id,
      provider: provider.name,
      model: "Missing documents",
      registration: "TS-DEMO-MISSING",
      category: "bls",
      city: "Hyderabad",
    }, false)).toThrow("Submit the demo vehicle documents");
    const pendingStore = registerDemoAmbulance(DEMO_INITIAL_STORE, {
      providerId: provider.id,
      provider: provider.name,
      model: "Demo BLS",
      registration: "TS-DEMO-0001",
      category: "bls",
      city: "Hyderabad",
    }, true);
    const ambulance = pendingStore.ambulances[0];
    if (!ambulance) throw new Error("Ambulance was not registered.");

    expect(ambulance.verificationStatus).toBe("pending");
    expect(ambulance.available).toBe(false);
    expect(reviewDemoAmbulance(pendingStore, ambulance.id, "verified").ambulances[0]?.available).toBe(true);

    const incomplete = {
      ...pendingStore,
      ambulances: pendingStore.ambulances.map((item) =>
        item.id === ambulance.id ? { ...item, documentsSubmitted: false } : item),
    };
    expect(reviewDemoAmbulance(incomplete, ambulance.id, "verified")).toBe(incomplete);
  });

  it("registers drivers for admin review and only enables them after verification", () => {
    const provider = DEMO_INITIAL_STORE.providers.find((item) => item.status === "approved");
    if (!provider) throw new Error("No approved provider demo fixture.");
    const details = {
      providerId: provider.id,
      fullName: "Demo Driver Applicant",
      email: "new.driver@example.test",
      phone: "+91 90000 12345",
      licenseNumber: "TS-DEMO-NEW-001",
    };

    expect(() => registerDemoDriver(DEMO_INITIAL_STORE, details, false))
      .toThrow("Confirm the driver license documents");
    expect(() => registerDemoDriver(DEMO_INITIAL_STORE, {
      ...details,
      email: DEMO_INITIAL_STORE.drivers[0]?.email ?? details.email,
    }, true)).toThrow("already registered");

    const pendingStore = registerDemoDriver(DEMO_INITIAL_STORE, details, true);
    const applicant = pendingStore.drivers.find((driver) => driver.email === details.email);
    if (!applicant) throw new Error("Driver registration was not saved.");
    expect(applicant.status).toBe("pending");
    expect(applicant.available).toBe(false);
    expect(applicant.documentsSubmitted).toBe(true);
    expect(reviewDemoDriver(pendingStore, applicant.id, "verified")
      .drivers.find((driver) => driver.id === applicant.id)?.available).toBe(true);
  });

  it("limits booking creation to verified vehicles and lets admins approve providers and drivers", () => {
    const pendingAmbulance = DEMO_INITIAL_STORE.ambulances.find((item) => item.verificationStatus === "pending");
    if (!pendingAmbulance) throw new Error("No pending ambulance demo fixture.");
    expect(() => makeDemoBooking({
      pickup: "Demo pickup",
      hospitalName: "Demo hospital",
      ambulance: pendingAmbulance,
    })).toThrow("Only verified, available demo ambulances");

    const pendingProvider = DEMO_INITIAL_STORE.providers.find((item) => item.status === "pending_approval");
    const pendingDriver = DEMO_INITIAL_STORE.drivers.find((item) => item.status === "pending");
    const pendingBooking = DEMO_INITIAL_STORE.bookings.find((item) => item.status === "pending_approval");
    if (!pendingProvider || !pendingDriver || !pendingBooking) {
      throw new Error("Required pending demo records are missing.");
    }
    expect(reviewDemoProvider(DEMO_INITIAL_STORE, pendingProvider.id, "approved")
      .providers.find((item) => item.id === pendingProvider.id)?.status).toBe("approved");
    const verifiedStore = reviewDemoDriver(DEMO_INITIAL_STORE, pendingDriver.id, "verified");
    expect(verifiedStore.drivers.find((item) => item.id === pendingDriver.id)?.available).toBe(true);

    const approvedBooking: DemoBooking = { ...pendingBooking, status: "approved" };
    const assignableStore = {
      ...DEMO_INITIAL_STORE,
      bookings: [approvedBooking, ...DEMO_INITIAL_STORE.bookings.filter((item) => item.id !== pendingBooking.id)],
    };
    const assigned = assignDemoDriver(assignableStore, pendingBooking.id, "driver-demo-01");
    expect(assigned.bookings.find((item) => item.id === pendingBooking.id)?.driverId).toBe("driver-demo-01");
  });

  it("captures approved booking payments once with a traceable demo reference", () => {
    const pending = DEMO_INITIAL_STORE.bookings.find((item) => item.status === "pending_approval");
    if (!pending) throw new Error("No pending booking demo fixture.");
    const approvedPending: DemoBooking = { ...pending, status: "approved" };
    const approvedStore = {
      ...DEMO_INITIAL_STORE,
      bookings: [approvedPending, ...DEMO_INITIAL_STORE.bookings.filter((item) => item.id !== pending.id)],
    };
    const paid = simulateDemoBookingPayment(approvedStore, pending.id, "upi");
    const payment = paid.payments[0];
    if (!payment) throw new Error("Demo payment was not created.");

    expect(payment.status).toBe("captured");
    expect(payment.reconciled).toBe(true);
    expect(payment.bookingId).toBe(pending.id);
    expect(paid.walletTransactions.some((item) =>
      item.category === "booking_payment" && item.bookingId === pending.id)).toBe(true);
    expect(simulateDemoBookingPayment(paid, pending.id, "upi").payments).toHaveLength(paid.payments.length);
  });

  it("migrates older seed records without accidentally verifying pending vehicles", () => {
    const oldStore = {
      ...DEMO_INITIAL_STORE,
      drivers: DEMO_INITIAL_STORE.drivers.map((driver) => ({ ...driver, available: true })),
      ambulances: DEMO_INITIAL_STORE.ambulances.map((ambulance) => ({
        ...ambulance,
        verificationStatus: undefined,
      })),
    };
    window.localStorage.setItem("mediconnect-marketplace-demo-v1", JSON.stringify(oldStore));

    const migrated = loadDemoStore();
    expect(migrated.ambulances.find((item) => item.id === "a-14")?.verificationStatus).toBe("pending");
    expect(migrated.ambulances.find((item) => item.id === "a-15")?.verificationStatus).toBe("pending");
    expect(migrated.drivers.find((item) => item.id === "driver-demo-02")?.available).toBe(false);
    expect(migrated.drivers.find((item) => item.id === "driver-demo-01")?.available).toBe(true);
  });

  it("keeps the rounded commission split exact and settles eligible trips once", () => {
    const settings = {
      ...DEMO_INITIAL_STORE.settings,
      commissionPercentages: { platform: 33.3, provider: 33.3, driver: 20, hospital: 8.4, referral: 5 },
    };
    expect(commissionPercentagesAreValid(settings.commissionPercentages)).toBe(true);
    const split = calculateDemoCommissions(1451, true, settings);
    expect(split.platform + split.provider + split.driver + split.hospital + split.referral).toBe(1451);

    const seedBooking = DEMO_INITIAL_STORE.bookings.find((item) => item.status === "approved");
    if (!seedBooking) throw new Error("No approved booking demo fixture.");
    const booking: DemoBooking = {
      ...seedBooking,
      id: "booking-test-settlement",
      status: "approved",
      paymentStatus: "paid",
      driverId: "driver-demo-01",
      tripStatus: "reached_hospital",
      referralPartnerId: "referral-demo-01",
    };
    const before = {
      ...DEMO_INITIAL_STORE,
      bookings: [booking, ...DEMO_INITIAL_STORE.bookings],
      settings,
    };
    const settled = advanceDemoTrip(before, booking.id);
    const transactions = settled.walletTransactions.filter((item) => item.bookingId === booking.id);
    expect(settled.bookings.find((item) => item.id === booking.id)?.tripStatus).toBe("completed");
    expect(transactions.length).toBeGreaterThan(0);
    expect(advanceDemoTrip(settled, booking.id).walletTransactions.filter((item) => item.bookingId === booking.id)).toHaveLength(transactions.length);
  });
});
