import { estimatePrice, type PricingEstimateInput } from "./pricingCalculator";

// Keep published examples aligned with the calculator used by the enquiry form.
// The service page displays these assumptions next to the estimates.
const exampleInput: PricingEstimateInput = {
  service: "Fönsterputs", sqm: 75, rooms: 3, bathrooms: 1, frequency: "Engång",
  condition: "Normal", furnished: "Möblerad", pets: "Nej", floor: 0,
  elevator: "Ja", parking: "Ja", access: "Normal", shortNotice: "Nej", weekend: "Nej",
  windows: 8, windowSide: "Båda sidor", balconyGlass: "Nej", officeVisits: 1,
  officeToilets: 1, kitchen: "Ja", selectedAddOns: [], useRut: true
};

export const windowCleaningExamples = [8, 20].map((windows) => ({
  windows,
  estimate: estimatePrice({ ...exampleInput, windows })
}));
