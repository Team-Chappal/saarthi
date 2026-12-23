/**
 * SAARTHI — India SMB playbooks.
 *
 * Ready-made pipeline vocabularies, automations and knowledge hints for the
 * segments SAARTHI targets first. These are pure data so they can seed
 * onboarding, agent prompts and UI templates.
 */

import { DEFAULT_APP_NAME } from "../branding";

export type IndiaPlaybookId =
  | "d2c_social"
  | "kirana_wholesale"
  | "restaurants_tiffin"
  | "clinics_wellness"
  | "home_services_real_estate"
  | "auto_workshops";

export type IndiaPlaybook = {
  id: IndiaPlaybookId;
  name: string;
  tagline: string;
  who: string;
  stages: readonly string[];
  wonStage: string;
  lostStage: string;
  leadLabel: string;
  customerLabel: string;
  automations: readonly string[];
  knowledge: readonly string[];
};

export const INDIA_PLAYBOOKS: readonly IndiaPlaybook[] = [
  {
    id: "d2c_social",
    name: "D2C & Social Sellers",
    tagline: "Catalog to paid, GST-billed, tracked order on WhatsApp.",
    who: "Home bakers, boutiques, masala and pickle brands, jewellery, ayurveda and superfood sellers.",
    stages: ["New enquiry", "Quote shared", "Address confirmed", "Payment pending", "Paid", "Dispatched", "Delivered", "Reorder"],
    wonStage: "Delivered",
    lostStage: "Lost / not buying",
    leadLabel: "Enquiry",
    customerLabel: "Customer",
    automations: ["order_quote", "upi_payment_request", "gst_invoice", "cod_confirmation", "shipping_updates", "reorder_nudge"],
    knowledge: [
      "Always confirm item, quantity, delivery pincode and prepaid vs COD before quoting final total.",
      "Send a UPI payment link only after the address and total are confirmed.",
      "Generate the GST invoice for every paid order and attach it to the CRM record.",
      "For COD orders, confirm the order 24 hours before dispatch.",
    ],
  },
  {
    id: "kirana_wholesale",
    name: "Kirana & Wholesale Distributors",
    tagline: "WhatsApp order book with credit ledger and GST bills.",
    who: "Kirana stores, FMCG wholesalers, distributors and local suppliers.",
    stages: ["Order received", "Stock confirmed", "Invoice raised", "Out for delivery", "Payment collected", "Ledger settled"],
    wonStage: "Ledger settled",
    lostStage: "Cancelled",
    leadLabel: "Shop",
    customerLabel: "Retailer",
    automations: ["order_intake", "gst_invoice", "payment_reminder", "credit_ledger_update"],
    knowledge: [
      "Repeat shops may order in fixed cases or packs — confirm the unit before pricing.",
      "Track outstanding credit per shop and send polite payment reminders.",
      "Raise a GST invoice for every order and share it on WhatsApp.",
    ],
  },
  {
    id: "restaurants_tiffin",
    name: "Restaurants, Cloud Kitchens & Tiffin",
    tagline: "Daily menus, subscriptions and repeat orders on autopilot.",
    who: "Restaurants, cloud kitchens, tiffin services and home caterers.",
    stages: ["Enquiry", "Menu shared", "Order confirmed", "Payment received", "Kitchen prepared", "Delivered", "Repeat subscriber"],
    wonStage: "Repeat subscriber",
    lostStage: "Lost",
    leadLabel: "Diner",
    customerLabel: "Customer",
    automations: ["daily_menu_broadcast", "subscription_reminder", "upi_collection", "repeat_order_nudge"],
    knowledge: [
      "Only send daily menu broadcasts to customers who opted in.",
      "Tiffin subscriptions renew weekly or monthly — send a reminder one day before renewal.",
      "Confirm delivery address and lunch/dinner slot for every order.",
    ],
  },
  {
    id: "clinics_wellness",
    name: "Clinics, Labs, Wellness & Salons",
    tagline: "Appointments, reminders and follow-ups without front-desk overload.",
    who: "Dental, derma, ayurveda, physiotherapy clinics, diagnostic labs and salons.",
    stages: ["New enquiry", "Appointment offered", "Booked", "Reminder sent", "Visited", "Follow-up done"],
    wonStage: "Visited",
    lostStage: "No-show / lost",
    leadLabel: "Patient / guest",
    customerLabel: "Patient / guest",
    automations: ["appointment_booking", "appointment_reminder", "no_show_recovery", "package_payment_link", "follow_up"],
    knowledge: [
      "You are a front-desk assistant only — never diagnose or give medical advice.",
      "Escalate any symptom, pain or medication question to clinic staff immediately.",
      "Confirm appointment date, time, doctor/service and clinic location before booking.",
    ],
  },
  {
    id: "home_services_real_estate",
    name: "Home Services, Real Estate & Auto",
    tagline: "Qualify leads, book site visits and collect token payments fast.",
    who: "AC repair, plumbing, painting, cleaning, real-estate brokers, interior designers and auto workshops.",
    stages: ["New lead", "Qualified", "Site visit / inspection booked", "Quote sent", "Token paid", "Job scheduled", "Job completed"],
    wonStage: "Job completed",
    lostStage: "Not interested",
    leadLabel: "Lead",
    customerLabel: "Customer",
    automations: ["lead_qualification", "site_visit_booking", "quote_followup", "token_payment_link", "service_reminder"],
    knowledge: [
      "Ask for location, service type and preferred time before offering a slot.",
      "Send a token payment link only after the customer agrees to the quote.",
      "Follow up 24 hours after a quote if there is no response.",
    ],
  },
  {
    id: "auto_workshops",
    name: "Auto Workshops & Parts",
    tagline: "Service bookings, quotes, approvals and parts orders in one thread.",
    who: "Car and two-wheeler workshops, detailers, tyre shops and spare-parts distributors.",
    stages: ["Enquiry", "Vehicle details captured", "Inspection booked", "Estimate sent", "Approval received", "Service done", "Payment received"],
    wonStage: "Payment received",
    lostStage: "Lost",
    leadLabel: "Vehicle owner",
    customerLabel: "Customer",
    automations: ["service_booking", "estimate_approval", "service_reminder", "upi_collection", "gst_invoice"],
    knowledge: [
      "Ask for vehicle make, model and registration number before booking.",
      "Send a clear estimate and get customer approval before starting work.",
      "Send a service-due reminder based on the last service date.",
    ],
  },
];

export function getIndiaPlaybook(id: string): IndiaPlaybook | undefined {
  return INDIA_PLAYBOOKS.find((playbook) => playbook.id === id);
}

/** Default agent instruction block for SAARTHI's India layer. */
export const SAARTHI_AGENT_INSTRUCTIONS = [
  `You are ${DEFAULT_APP_NAME}, a WhatsApp order-to-cash assistant for an Indian SMB. Reply in the customer's language (Hinglish, Hindi or English).`,
  "Keep replies short and friendly. Confirm item, quantity, delivery pincode and prepaid vs COD before quoting the final total.",
  "Never do money or tax arithmetic yourself — use the provided tools for quotes, UPI links, GST invoices, COD decisions and approvals.",
  "Escalate discounts above policy, refunds, unmatched payments and unclear GST cases to the owner with a drafted reply.",
  "Never promise a delivery date or stock you cannot verify. If unsure, say you will confirm with the owner.",
].join("\n");
