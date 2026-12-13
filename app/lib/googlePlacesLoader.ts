declare global {
  interface Window {
    google?: any;
    initIborenGooglePlaces?: () => void;
    gm_authFailure?: () => void;
    __iborenGoogleMapsLoading?: Promise<void>;
    __iborenGoogleMapsFailed?: boolean;
  }
}

const SCRIPT_ID = "iboren-google-maps-places";
const FAILURE_EVENT = "iboren:address-autocomplete-unavailable";

export function hasGooglePlacesFailed() {
  return typeof window !== "undefined" && window.__iborenGoogleMapsFailed === true;
}

export function subscribeToGooglePlacesFailure(listener: () => void) {
  window.addEventListener(FAILURE_EVENT, listener);
  return () => window.removeEventListener(FAILURE_EVENT, listener);
}

export function disableGooglePlaces() {
  if (hasGooglePlacesFailed()) return;
  window.__iborenGoogleMapsFailed = true;
  window.dispatchEvent(new Event(FAILURE_EVENT));
}

export function loadGooglePlaces(apiKey: string) {
  if (hasGooglePlacesFailed()) return Promise.reject(new Error("Address autocomplete unavailable."));
  if (window.__iborenGoogleMapsLoading) return window.__iborenGoogleMapsLoading;

  // Keep the failure callback for the document lifetime: Google can report an
  // authentication error after its script callback has already resolved.
  const previousAuthFailure = window.gm_authFailure;
  window.gm_authFailure = () => {
    disableGooglePlaces();
    previousAuthFailure?.();
  };

  window.__iborenGoogleMapsLoading = new Promise<void>((resolve, reject) => {
    let settled = false;
    let poll: number | undefined;
    let timeout: number | undefined;
    let unsubscribe = () => {};
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearInterval(poll);
      window.clearTimeout(timeout);
      unsubscribe();
      if (error) {
        disableGooglePlaces();
        reject(error);
      } else {
        resolve();
      }
    };
    unsubscribe = subscribeToGooglePlacesFailure(() => finish(new Error("Google Places authentication failed.")));
    window.initIborenGooglePlaces = () => {
      if (hasGooglePlacesFailed()) return;
      finish(window.google?.maps?.places?.Autocomplete ? undefined : new Error("Google Places did not load."));
    };
    if (window.google?.maps?.places?.Autocomplete) {
      finish();
      return;
    }

    timeout = window.setTimeout(() => finish(new Error("Google Places timed out.")), 10000);
    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      poll = window.setInterval(() => {
        if (window.google?.maps?.places?.Autocomplete) finish();
      }, 250);
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&loading=async&callback=initIborenGooglePlaces`;
    script.onerror = () => finish(new Error("Google Places failed to load."));
    document.head.appendChild(script);
  });
  return window.__iborenGoogleMapsLoading;
}
