import { describe, expect, it } from "vitest";
import {
  DEMO_AMBULANCES,
  DEMO_INITIAL_STORE,
  distanceKm,
  getAvailableDemoAmbulances,
  makeDemoBooking,
} from "@/lib/demo-marketplace";

describe("demo ambulance marketplace", () => {
  it("calculates distance for sorting nearby vehicles", () => {
    const distance = distanceKm(
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 1 },
    );

    expect(distance).toBeGreaterThan(111);
    expect(distance).toBeLessThan(112);
  });

  it("creates new requests in the admin approval queue", () => {
    const ambulance = DEMO_AMBULANCES.find((item) => item.id === "a-1");
    if (!ambulance) throw new Error("Missing ambulance demo fixture.");
    const booking = makeDemoBooking({
      pickup: "Demo pickup",
      hospitalName: "Demo hospital",
      ambulance,
    });

    expect(booking.status).toBe("pending_approval");
    expect(booking.hospitalName).toBe("Demo hospital");
  });

  it("only lists available and unreserved ambulances for new requests", () => {
    const availableIds = getAvailableDemoAmbulances(DEMO_INITIAL_STORE).map(
      (ambulance) => ambulance.id,
    );

    expect(availableIds).toEqual([
      "a-1",
      "a-4",
      "a-5",
      "a-7",
      "a-8",
      "a-9",
      "a-10",
      "a-11",
      "a-12",
      "a-13",
    ]);
  });
});
