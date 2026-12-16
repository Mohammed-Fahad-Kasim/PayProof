export type LandingSubmission = {
  name: string;
  initials: string;
  utr: string;
  app: "GPay" | "PhonePe" | "Paytm";
  amount: number;
  status: "clean" | "duplicate" | "mismatch";
};

export const landingSubmissions: LandingSubmission[] = [
  { name: "Riya Patel", initials: "RP", utr: "428193847562", app: "GPay", amount: 299, status: "clean" },
  { name: "Kabir Mehta", initials: "KM", utr: "428193847562", app: "PhonePe", amount: 299, status: "duplicate" },
  { name: "Sana Nair", initials: "SN", utr: "991204837465", app: "Paytm", amount: 199, status: "mismatch" },
  { name: "Aarav Sharma", initials: "AS", utr: "771209384756", app: "GPay", amount: 299, status: "clean" },
];
