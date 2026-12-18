import type { DemoSettings } from "@/lib/demo-platform.schema";

export function calculateDemoCommissions(
  amount: number,
  hasReferral: boolean,
  settings: DemoSettings,
) {
  const pct = (percentage: number) => Math.round((amount * percentage) / 100);
  const provider = pct(settings.commissionPercentages.provider);
  const driver = pct(settings.commissionPercentages.driver);
  const hospital = pct(settings.commissionPercentages.hospital);
  const referral = hasReferral ? pct(settings.commissionPercentages.referral) : 0;
  return {
    platform: amount - provider - driver - hospital - referral,
    provider,
    driver,
    hospital,
    referral,
  };
}

export function commissionPercentagesAreValid(percentages: DemoSettings["commissionPercentages"]) {
  return Object.values(percentages).every((value) => Number.isFinite(value) && value >= 0 && value <= 100)
    && Math.abs(Object.values(percentages).reduce((sum, value) => sum + value, 0) - 100) < 1e-8;
}
