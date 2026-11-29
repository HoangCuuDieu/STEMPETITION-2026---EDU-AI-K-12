export const PROFILE_GROUPS = [
  { id: "elements", label: "I. Đơn chất", max: 20 },
  { id: "molecular", label: "II. Vô cơ phân tử", max: 48 },
  { id: "ionic", label: "III. Vô cơ tinh thể ion", max: 60 },
  { id: "hydrocarbons", label: "IV. Hydrocarbon", max: 76 },
  { id: "alcohols", label: "V. Alcohol · aldehyde · ketone", max: 84 },
  { id: "acids", label: "VI. Acid · ester · ether", max: 91 },
  { id: "amines", label: "VII. Amine · amino acid · đường · phenol", max: 100 },
] as const;

export function chemicalProfileGroup(orderNumber: number) {
  return PROFILE_GROUPS.find((group) => orderNumber <= group.max)!;
}
