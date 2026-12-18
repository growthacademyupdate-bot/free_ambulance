import type { DemoStore } from "@/lib/demo-platform";

export {
  assignDemoDriver,
  DEMO_AMBULANCES,
  DEMO_HOSPITALS,
  DEMO_INITIAL_STORE,
  makeDemoBooking,
  reviewDemoAmbulance,
  reviewDemoDriver,
  reviewDemoHospitalApplication,
  reviewDemoProvider,
  updateDemoSettings,
  useDemoStore,
  type DemoAmbulance,
  type DemoBooking,
  type DemoHospital,
  type DemoStore,
} from "@/lib/demo-platform";

export function getAvailableDemoAmbulances(store: DemoStore) {
  const reservedAmbulances = new Set(
    store.bookings
      .filter((booking) => booking.status !== "rejected" && booking.tripStatus !== "completed")
      .map((booking) => booking.ambulanceId),
  );
  return store.ambulances.filter(
    (ambulance) =>
      ambulance.available &&
      ambulance.verificationStatus === "verified" &&
      !reservedAmbulances.has(ambulance.id),
  );
}

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

export function distanceKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
) {
  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
