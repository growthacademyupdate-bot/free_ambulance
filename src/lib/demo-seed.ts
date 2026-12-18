import { calculateDemoCommissions } from "@/lib/demo-finance";
import { DEFAULT_DEMO_SETTINGS, type DemoAmbulance, type DemoBooking, type DemoDriver, type DemoHospital, type DemoHospitalApplication, type DemoPatient, type DemoPayment, type DemoProvider, type DemoReferralPartner, type DemoStore, type DemoWallet, type DemoWalletTransaction, type DemoTripStatus } from "@/lib/demo-platform.schema";

function seedAt<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`Missing ${label} demo fixture at index ${index}.`);
  return item;
}

export const DEMO_HOSPITALS: DemoHospital[] = [
  { id: "h-1", name: "MediCare Multispeciality Hospital", area: "Madhapur", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 1100", beds: 320, specialties: ["Emergency", "Cardiology", "Neurology"], status: "approved" },
  { id: "h-2", name: "Sunrise Institute of Medical Sciences", area: "Kukatpally", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 2200", beds: 210, specialties: ["Emergency", "Orthopaedics", "ICU"], status: "approved" },
  { id: "h-3", name: "GreenLife Heart & Trauma Centre", area: "Banjara Hills", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 3300", beds: 180, specialties: ["Cardiac", "Trauma", "Emergency"], status: "approved" },
  { id: "h-4", name: "City General Hospital", area: "Secunderabad", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 4400", beds: 260, specialties: ["Emergency", "General Medicine", "Paediatrics"], status: "approved" },
  { id: "h-5", name: "Lotus Women & Children Hospital", area: "Gachibowli", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 5500", beds: 145, specialties: ["Maternity", "Neonatal", "Paediatrics"], status: "approved" },
  { id: "h-6", name: "Riverbend Community Hospital", area: "LB Nagar", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 6600", beds: 120, specialties: ["Emergency", "General Medicine", "Surgery"], status: "approved" },
  { id: "h-7", name: "Oakridge Medical Centre", area: "Kondapur", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 7700", beds: 190, specialties: ["Emergency", "Neurology", "ICU"], status: "approved" },
  { id: "h-8", name: "NorthStar Multispeciality", area: "Miyapur", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 8800", beds: 160, specialties: ["Cardiology", "Orthopaedics", "Emergency"], status: "approved" },
  { id: "h-9", name: "Jubilee Medical Institute", area: "Jubilee Hills", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 9900", beds: 230, specialties: ["Trauma", "Surgery", "Emergency"], status: "approved" },
  { id: "h-10", name: "Hope Children's Hospital", area: "Dilsukhnagar", city: "Hyderabad", state: "Telangana", phone: "+91 40 4000 1010", beds: 110, specialties: ["Neonatal", "Paediatrics", "Maternity"], status: "approved" },
];

const AMBULANCE_SEEDS: Array<Omit<DemoAmbulance, "providerId" | "verificationStatus" | "documentsSubmitted">> = [
  { id: "a-1", provider: "Rapid Response Ambulance Network", model: "Force Traveller BLS", registration: "TS09 DEMO 101", category: "bls", city: "Hyderabad", latitude: 17.4435, longitude: 78.3772, etaMinutes: 6, estimatedFare: 1450, available: true },
  { id: "a-2", provider: "CityCare Emergency Fleet", model: "Tata Winger ALS", registration: "TS09 DEMO 202", category: "als", city: "Hyderabad", latitude: 17.435, longitude: 78.448, etaMinutes: 9, estimatedFare: 2100, available: false },
  { id: "a-3", provider: "LifeLine Critical Care", model: "ICU Mobile Unit", registration: "TS09 DEMO 303", category: "icu", city: "Hyderabad", latitude: 17.412, longitude: 78.407, etaMinutes: 11, estimatedFare: 3400, available: false },
  { id: "a-4", provider: "LittleSteps Neonatal Care", model: "Neonatal Transport Unit", registration: "TS09 DEMO 404", category: "neonatal", city: "Hyderabad", latitude: 17.46, longitude: 78.36, etaMinutes: 13, estimatedFare: 3900, available: true },
  { id: "a-5", provider: "HeartFirst Ambulance Services", model: "Cardiac ALS Unit", registration: "TS09 DEMO 505", category: "cardiac", city: "Hyderabad", latitude: 17.39, longitude: 78.48, etaMinutes: 17, estimatedFare: 3200, available: true },
  { id: "a-6", provider: "Metro Patient Transport", model: "Force Traveller Basic", registration: "TS09 DEMO 606", category: "basic", city: "Hyderabad", latitude: 17.49, longitude: 78.4, etaMinutes: 19, estimatedFare: 1100, available: false },
  { id: "a-7", provider: "Metro Rapid Response", model: "Force Traveller BLS", registration: "TS09 DEMO 707", category: "bls", city: "Hyderabad", latitude: 17.4285, longitude: 78.394, etaMinutes: 8, estimatedFare: 1350, available: true },
  { id: "a-8", provider: "Secunderabad Patient Care", model: "Tata Winger Basic", registration: "TS09 DEMO 808", category: "basic", city: "Hyderabad", latitude: 17.45, longitude: 78.5, etaMinutes: 12, estimatedFare: 1050, available: true },
  { id: "a-9", provider: "CriticalCare ALS Network", model: "Advanced Life Support Unit", registration: "TS09 DEMO 909", category: "als", city: "Hyderabad", latitude: 17.44, longitude: 78.35, etaMinutes: 10, estimatedFare: 2250, available: true },
  { id: "a-10", provider: "LittleStars Pediatric Transport", model: "Neonatal Transport Unit", registration: "TS09 DEMO 110", category: "neonatal", city: "Hyderabad", latitude: 17.468, longitude: 78.36, etaMinutes: 14, estimatedFare: 3750, available: true },
  { id: "a-11", provider: "Heartline Emergency Services", model: "Cardiac Response Unit", registration: "TS09 DEMO 111", category: "cardiac", city: "Hyderabad", latitude: 17.44, longitude: 78.46, etaMinutes: 11, estimatedFare: 3100, available: true },
  { id: "a-12", provider: "Dilsukhnagar City Ambulance", model: "Force Traveller Basic", registration: "TS09 DEMO 112", category: "basic", city: "Hyderabad", latitude: 17.368, longitude: 78.524, etaMinutes: 16, estimatedFare: 1150, available: true },
  { id: "a-13", provider: "GreenCross Critical Care", model: "Mobile ICU Unit", registration: "TS09 DEMO 113", category: "icu", city: "Hyderabad", latitude: 17.39, longitude: 78.44, etaMinutes: 12, estimatedFare: 3500, available: true },
  { id: "a-14", provider: "Miyapur BLS Ambulance Service", model: "Force Traveller BLS", registration: "TS09 DEMO 114", category: "bls", city: "Hyderabad", latitude: 17.496, longitude: 78.36, etaMinutes: 18, estimatedFare: 1400, available: true },
  { id: "a-15", provider: "Hope Medical Transport", model: "Tata Winger Basic", registration: "TS09 DEMO 115", category: "basic", city: "Hyderabad", latitude: 17.33, longitude: 78.4, etaMinutes: 20, estimatedFare: 1250, available: true },
];

export const DEMO_AMBULANCES: DemoAmbulance[] = AMBULANCE_SEEDS.map((ambulance, index) => ({
  ...ambulance,
  providerId: `provider-demo-${String(index + 1).padStart(2, "0")}`,
  verificationStatus: index < 13 ? "verified" : "pending",
  documentsSubmitted: true,
}));

export const DEMO_PROVIDERS: DemoProvider[] = DEMO_AMBULANCES.map((ambulance, index) => ({
  id: ambulance.providerId,
  name: ambulance.provider,
  contactPerson: `Provider Manager ${index + 1}`,
  email: `provider${String(index + 1).padStart(2, "0")}@example.test`,
  phone: `+91 90000 ${String(10000 + index).slice(-5)}`,
  city: ambulance.city,
  status: index < 13 ? "approved" : "pending_approval",
}));

const DRIVER_NAMES = [
  "Arjun Reddy", "Kiran Kumar", "Suresh Naidu", "Ravi Teja", "Vikram Rao",
  "Naveen Goud", "Anil Kumar", "Mohan Das", "Rajesh Yadav", "Prakash Reddy",
  "Sandeep Kumar", "Mahesh Babu", "Ramesh Naik", "Venkat Rao", "Sai Charan",
  "Harish Varma", "Krishna Murthy", "Dinesh Reddy", "Tarun Kumar", "Bharat Singh",
];

export const DEMO_DRIVERS: DemoDriver[] = DRIVER_NAMES.map((fullName, index) => ({
  id: `driver-demo-${String(index + 1).padStart(2, "0")}`,
  providerId: seedAt(DEMO_PROVIDERS, index % 13, "provider").id,
  fullName,
  email: `driver${String(index + 1).padStart(2, "0")}@example.test`,
  phone: `+91 91000 ${String(20000 + index).slice(-5)}`,
  licenseNumber: `TS-DEMO-LIC-${String(index + 1).padStart(4, "0")}`,
  status: index < 18 ? "verified" : "pending",
  available: index < 18 && index !== 1,
  documentsSubmitted: true,
}));

const PATIENT_FIRST_NAMES = [
  "Aarav", "Aanya", "Aditya", "Anika", "Arjun", "Diya", "Ishaan", "Kavya", "Krishna", "Mira",
  "Neha", "Nikhil", "Pooja", "Rahul", "Riya", "Rohan", "Saanvi", "Sai", "Sanjay", "Tara",
  "Uday", "Varun", "Vihaan", "Zara", "Abhay",
];
const PATIENT_LAST_NAMES = [
  "Sharma", "Reddy", "Patel", "Rao", "Kumar", "Naidu", "Das", "Singh", "Mehta", "Iyer",
];
const DEMO_CITIES = ["Hyderabad", "Secunderabad", "Miyapur", "Kukatpally", "Gachibowli"];

export const DEMO_PATIENTS: DemoPatient[] = Array.from({ length: 50 }, (_, index) => ({
  id: `patient-demo-${String(index + 1).padStart(2, "0")}`,
  fullName: `${seedAt(PATIENT_FIRST_NAMES, index % PATIENT_FIRST_NAMES.length, "patient first name")} ${seedAt(PATIENT_LAST_NAMES, index % PATIENT_LAST_NAMES.length, "patient last name")}`,
  email: `patient${String(index + 1).padStart(2, "0")}@example.test`,
  phone: `+91 92000 ${String(30000 + index).slice(-5)}`,
  city: seedAt(DEMO_CITIES, index % DEMO_CITIES.length, "city"),
}));

export const DEMO_REFERRAL_PARTNERS: DemoReferralPartner[] = [
  { id: "referral-demo-01", name: "CareConnect Associates", email: "careconnect@example.test", phone: "+91 93000 40001", city: "Hyderabad", referralCode: "CARE1001", status: "active" },
  { id: "referral-demo-02", name: "HealthBridge Network", email: "healthbridge@example.test", phone: "+91 93000 40002", city: "Secunderabad", referralCode: "BRIDGE1002", status: "active" },
  { id: "referral-demo-03", name: "Community First", email: "community@example.test", phone: "+91 93000 40003", city: "Miyapur", referralCode: "FIRST1003", status: "active" },
  { id: "referral-demo-04", name: "Wellness Connect", email: "wellness@example.test", phone: "+91 93000 40004", city: "Kukatpally", referralCode: "WELL1004", status: "active" },
  { id: "referral-demo-05", name: "MedAccess Partners", email: "medaccess@example.test", phone: "+91 93000 40005", city: "Gachibowli", referralCode: "ACCESS1005", status: "active" },
];

const TRIP_PROGRESS: DemoTripStatus[] = [
  "driver_assigned",
  "driver_reached",
  "patient_picked_up",
  "reached_hospital",
  "completed",
];

export const DEMO_BOOKINGS: DemoBooking[] = Array.from({ length: 30 }, (_, index): DemoBooking => {
  const ambulanceIndex = index === 0 ? 1 : index === 1 ? 2 : (index + 3) % 13;
  const ambulance = seedAt(DEMO_AMBULANCES, ambulanceIndex, "ambulance");
  const hospital = seedAt(DEMO_HOSPITALS, index % DEMO_HOSPITALS.length, "hospital");
  const patient = seedAt(DEMO_PATIENTS, index, "patient");
  const status = index === 0 ? "pending_approval" : index === 2 ? "rejected" : "approved";
  const tripStatus = index === 0 || index === 2 ? "not_started" : index === 1 ? "driver_reached" : seedAt(TRIP_PROGRESS, TRIP_PROGRESS.length - 1, "trip status");
  const paymentStatus = status === "approved" ? "paid" : "unpaid";
  const driver = seedAt(DEMO_DRIVERS, index % 18, "driver");
  return {
    id: `booking-demo-${String(index + 1).padStart(3, "0")}`,
    pickup: `${seedAt(["Madhapur", "Jubilee Hills", "Kondapur", "Banjara Hills", "Miyapur"], index % 5, "pickup area")}, Hyderabad`,
    hospitalName: hospital.name,
    hospitalId: hospital.id,
    ambulanceId: ambulance.id,
    ambulanceModel: ambulance.model,
    patientId: patient.id,
    patientName: patient.fullName,
    driverId: status === "approved" ? driver.id : null,
    referralPartnerId: index % 3 === 0 ? seedAt(DEMO_REFERRAL_PARTNERS, index % DEMO_REFERRAL_PARTNERS.length, "referral partner").id : null,
    category: ambulance.category,
    estimatedFare: ambulance.estimatedFare,
    etaMinutes: ambulance.etaMinutes,
    createdAt: new Date(Date.UTC(2026, 11, 17, 12, 0) - index * 36e5).toISOString(),
    status,
    paymentStatus,
    paymentMethod: paymentStatus === "paid" ? (index % 2 === 0 ? "upi" : "card") : null,
    tripStatus,
  };
});

export const DEMO_HOSPITAL_APPLICATIONS: DemoHospitalApplication[] = [
  { id: "hospital-app-demo-01", name: "Westside Emergency Centre", adminName: "Demo Contact 1", email: "westside@example.test", phone: "+91 94000 50001", address: "Plot 14, Hitech City Road", city: "Hyderabad", state: "Telangana", beds: 80, specialties: ["Emergency", "General Medicine"], feePaid: true, paymentId: "pay-demo-hosp-01", status: "pending_approval", createdAt: "2026-12-16T08:30:00.000Z" },
  { id: "hospital-app-demo-02", name: "SilverOak Trauma Hospital", adminName: "Demo Contact 2", email: "silveroak@example.test", phone: "+91 94000 50002", address: "Road 6, Jubilee Hills", city: "Hyderabad", state: "Telangana", beds: 125, specialties: ["Trauma", "Orthopaedics"], feePaid: true, paymentId: "pay-demo-hosp-02", status: "pending_approval", createdAt: "2026-12-15T09:10:00.000Z" },
];

export const DEMO_PAYMENTS: DemoPayment[] = [
  ...DEMO_BOOKINGS.map((booking, index) => ({
    id: `payment-demo-${String(index + 1).padStart(3, "0")}`,
    gatewayReference: `rzp_test_demo_${String(index + 1).padStart(6, "0")}`,
    referenceId: booking.id,
    bookingId: booking.id,
    transactionType: "ambulance_booking" as const,
    amount: booking.estimatedFare,
    method: booking.paymentMethod ?? "upi",
    status: booking.paymentStatus === "paid" ? "captured" as const : index % 2 === 0 ? "pending" as const : "failed" as const,
    reconciled: true,
    createdAt: booking.createdAt,
  })),
  ...DEMO_HOSPITAL_APPLICATIONS.map((application) => ({
    id: application.paymentId,
    gatewayReference: `rzp_test_${application.paymentId}`,
    referenceId: application.id,
    bookingId: null,
    transactionType: "hospital_registration" as const,
    amount: DEFAULT_DEMO_SETTINGS.hospitalRegistrationFee,
    method: "upi" as const,
    status: "captured" as const,
    reconciled: true,
    createdAt: application.createdAt,
  })),
];

function walletOwners(): Array<{ id: string; ownerType: DemoWallet["ownerType"] }> {
  return [
    { id: "platform-demo", ownerType: "platform" },
    ...DEMO_HOSPITALS.map((hospital) => ({ id: hospital.id, ownerType: "hospital" as const })),
    ...DEMO_PROVIDERS.map((provider) => ({ id: provider.id, ownerType: "provider" as const })),
    ...DEMO_DRIVERS.map((driver) => ({ id: driver.id, ownerType: "driver" as const })),
    ...DEMO_PATIENTS.map((patient) => ({ id: patient.id, ownerType: "patient" as const })),
    ...DEMO_REFERRAL_PARTNERS.map((partner) => ({ id: partner.id, ownerType: "referral" as const })),
  ];
}

function buildSeedWalletTransactions(): DemoWalletTransaction[] {
  const transactions: DemoWalletTransaction[] = walletOwners().map((wallet, index) => ({
    id: `wallet-txn-opening-${String(index + 1).padStart(3, "0")}`,
    walletId: `wallet-${wallet.id}`,
    ownerId: wallet.id,
    ownerType: wallet.ownerType,
    bookingId: null,
    referenceId: `OPENING-DEMO-${String(index + 1).padStart(3, "0")}`,
    category: "opening_balance",
    type: "credit",
    amount: 1500 + (index * 475) % 9000,
    description: "Illustrative opening demo balance",
    createdAt: "2026-12-01T09:00:00.000Z",
  }));
  for (const payment of DEMO_PAYMENTS) {
    if (payment.status !== "captured") continue;
    transactions.push({
      id: `wallet-txn-${payment.id}-capture`,
      walletId: "wallet-platform-demo",
      ownerId: "platform-demo",
      ownerType: "platform",
      bookingId: payment.bookingId,
      referenceId: payment.referenceId,
      category: payment.transactionType === "hospital_registration" ? "hospital_registration" : "booking_payment",
      type: "credit",
      amount: payment.amount,
      description: payment.transactionType === "hospital_registration"
        ? `Demo registration fee · ${payment.gatewayReference}`
        : `Razorpay demo capture · ${payment.gatewayReference}`,
      createdAt: payment.createdAt,
    });
    const booking = DEMO_BOOKINGS.find((item) => item.id === payment.bookingId);
    if (!booking || booking.tripStatus !== "completed" || !booking.driverId) continue;
    const amounts = calculateDemoCommissions(payment.amount, Boolean(booking.referralPartnerId), DEFAULT_DEMO_SETTINGS);
    const providerId = DEMO_AMBULANCES.find((item) => item.id === booking.ambulanceId)?.providerId;
    const recipients = [
      { type: "provider" as const, id: providerId, amount: amounts.provider },
      { type: "driver" as const, id: booking.driverId, amount: amounts.driver },
      { type: "hospital" as const, id: booking.hospitalId, amount: amounts.hospital },
      ...(booking.referralPartnerId ? [{ type: "referral" as const, id: booking.referralPartnerId, amount: amounts.referral }] : []),
    ];
    for (const recipient of recipients) {
      if (!recipient.id || recipient.amount <= 0) continue;
      transactions.push({
        id: `wallet-txn-${payment.id}-${recipient.type}`,
        walletId: `wallet-${recipient.id}`,
        ownerId: recipient.id,
        ownerType: recipient.type,
        bookingId: booking.id,
        referenceId: booking.id,
        category: "commission",
        type: "credit",
        amount: recipient.amount,
        description: `${recipient.type} commission for ${booking.id}`,
        createdAt: payment.createdAt,
      });
    }
    const settlement = recipients.reduce((sum, recipient) => sum + recipient.amount, 0);
    if (settlement > 0) {
      transactions.push({
        id: `wallet-txn-${payment.id}-platform-settlement`,
        walletId: "wallet-platform-demo",
        ownerId: "platform-demo",
        ownerType: "platform",
        bookingId: booking.id,
        referenceId: booking.id,
        category: "commission",
        type: "debit",
        amount: settlement,
        description: `Partner commissions for ${booking.id}`,
        createdAt: payment.createdAt,
      });
    }
  }
  return transactions;
}

export const DEMO_WALLET_TRANSACTIONS = buildSeedWalletTransactions();

function buildSeedWallets(): DemoWallet[] {
  const balances = new Map(walletOwners().map((wallet) => [wallet.id, 0]));
  for (const transaction of DEMO_WALLET_TRANSACTIONS) {
    const previous = balances.get(transaction.ownerId) ?? 0;
    balances.set(transaction.ownerId, previous + (transaction.type === "credit" ? transaction.amount : -transaction.amount));
  }
  return walletOwners().map((wallet) => ({
    id: `wallet-${wallet.id}`,
    ownerId: wallet.id,
    ownerType: wallet.ownerType,
    balance: balances.get(wallet.id) ?? 0,
  }));
}

export const DEMO_INITIAL_STORE: DemoStore = {
  hospitals: DEMO_HOSPITALS,
  ambulances: DEMO_AMBULANCES,
  bookings: DEMO_BOOKINGS,
  providers: DEMO_PROVIDERS,
  drivers: DEMO_DRIVERS,
  patients: DEMO_PATIENTS,
  referralPartners: DEMO_REFERRAL_PARTNERS,
  hospitalApplications: DEMO_HOSPITAL_APPLICATIONS,
  payments: DEMO_PAYMENTS,
  wallets: buildSeedWallets(),
  walletTransactions: DEMO_WALLET_TRANSACTIONS,
  settings: DEFAULT_DEMO_SETTINGS,
};
