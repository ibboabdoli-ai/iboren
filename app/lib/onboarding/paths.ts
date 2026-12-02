const paths = ["/cleaner/onboarding", "/admin/employees"];

export function isOnboardingPage(pathname: string) {
  return paths.some((path) => pathname === path || pathname.startsWith(path + "/"));
}
