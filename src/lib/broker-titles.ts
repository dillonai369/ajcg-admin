/**
 * Job titles offered in the broker forms. One list for both the "Add broker"
 * form and the editor — they used to offer two different sets, so a title
 * picked when adding someone wasn't in the editor's list (and vice versa).
 * A broker saved with any other title keeps it; the editor adds it to the list.
 */
export const BROKER_TITLES = [
  "Founder · Multifamily Broker",
  "Partner / Broker",
  "Senior Broker",
  "Commercial Broker",
  "Commercial Broker · Deal Operations Manager",
  "Associate Broker",
  "Transaction Coordinator",
  "Data Analyst",
] as const;
