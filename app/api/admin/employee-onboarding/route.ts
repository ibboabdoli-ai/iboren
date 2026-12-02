import { adminGet, adminPost, onOnboardingRequest } from "../../../lib/onboarding/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return onOnboardingRequest(() => adminGet(request));
}

export function POST(request: Request) {
  return onOnboardingRequest(() => adminPost(request));
}
