import { estimatePrice, type PricingEstimateInput, type PricingFrequency } from "./pricingCalculator";

const exampleInput: PricingEstimateInput = {
  service: "Hemstädning", sqm: 65, rooms: 3, bathrooms: 1, frequency: "Engång",
  condition: "Normal", furnished: "Möblerad", pets: "Nej", floor: 0,
  elevator: "Ja", parking: "Ja", access: "Normal", shortNotice: "Nej", weekend: "Nej",
  windows: 0, windowSide: "Båda sidor", balconyGlass: "Nej", officeVisits: 1,
  officeToilets: 1, kitchen: "Ja", selectedAddOns: [], useRut: true, supplies: "customer"
};
const frequencies: { label: string; value: PricingFrequency }[] = [
  { label: "Ett enstaka besök", value: "Engång" },
  { label: "Varannan vecka", value: "Varannan vecka" }
];

export const homeCleaningExamples = frequencies.map(({ label, value }) => ({
  label, estimate: estimatePrice({ ...exampleInput, frequency: value })
}));
