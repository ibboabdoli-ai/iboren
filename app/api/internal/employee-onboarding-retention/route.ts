import { onOnboardingRequest, runRetention } from "../../../lib/onboarding/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export function GET(request: Request) {
  return onOnboardingRequest(() => runRetention(request));
}

export function POST(request: Request) {
  return onOnboardingRequest(() => runRetention(request));
}
