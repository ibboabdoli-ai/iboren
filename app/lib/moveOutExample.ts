import { estimatePrice } from "./pricingCalculator";

export const moveOutExample = estimatePrice({
  service: "Flyttstädning", sqm: 65, rooms: 3, bathrooms: 1, frequency: "Engång", condition: "Normal",
  furnished: "Tom bostad", pets: "Nej", floor: 0, elevator: "Ja", parking: "Ja",
  access: "Normal", shortNotice: "Nej", weekend: "Nej", windows: 8,
  windowSide: "Båda sidor", balconyGlass: "Nej", officeVisits: 1, officeToilets: 1,
  kitchen: "Ja", selectedAddOns: [], useRut: true
});
