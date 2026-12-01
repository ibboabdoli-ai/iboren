import { employeeGet, employeePost, onOnboardingRequest } from "../../lib/onboarding/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return onOnboardingRequest(() => employeeGet(request));
}

export function POST(request: Request) {
  return onOnboardingRequest(() => employeePost(request));
}
