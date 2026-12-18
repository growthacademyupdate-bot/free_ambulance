import type { DemoDriver, DemoStore } from "@/lib/demo-platform.schema";

export function registerDemoDriver(
  store: DemoStore,
  details: Pick<DemoDriver, "providerId" | "fullName" | "email" | "phone" | "licenseNumber">,
  documentsSubmitted: boolean,
): DemoStore {
  if (!documentsSubmitted) throw new Error("Confirm the driver license documents before registering.");
  const provider = store.providers.find((item) => item.id === details.providerId);
  if (!provider || provider.status !== "approved") {
    throw new Error("Select an approved demo ambulance provider.");
  }
  const email = details.email.trim().toLowerCase();
  const licenseNumber = details.licenseNumber.trim().toUpperCase();
  if (!details.fullName.trim() || !email || !details.phone.trim() || !licenseNumber) {
    throw new Error("Enter the driver's name, email, phone and license number.");
  }
  if (store.drivers.some((driver) =>
    driver.email.toLowerCase() === email ||
    driver.licenseNumber.toLowerCase() === licenseNumber.toLowerCase())) {
    throw new Error("A demo driver with that email or license number is already registered.");
  }

  let sequence = store.drivers.length + 1;
  let id = `driver-demo-${String(sequence).padStart(2, "0")}`;
  while (store.drivers.some((driver) => driver.id === id)) {
    sequence += 1;
    id = `driver-demo-${String(sequence).padStart(2, "0")}`;
  }
  const driver: DemoDriver = {
    id,
    providerId: provider.id,
    fullName: details.fullName.trim(),
    email,
    phone: details.phone.trim(),
    licenseNumber,
    status: "pending",
    available: false,
    documentsSubmitted: true,
  };
  return { ...store, drivers: [driver, ...store.drivers] };
}

export function reviewDemoDriver(
  store: DemoStore,
  driverId: string,
  decision: "verified" | "rejected",
): DemoStore {
  const driver = store.drivers.find((item) => item.id === driverId);
  if (!driver || driver.status !== "pending"
    || (decision === "verified" && !driver.documentsSubmitted)) return store;
  return {
    ...store,
    drivers: store.drivers.map((item) =>
      item.id === driverId
        ? { ...item, status: decision, available: decision === "verified" }
        : item),
  };
}
