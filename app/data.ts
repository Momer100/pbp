import { format, addDays, differenceInCalendarDays } from "date-fns";
import { TZDate } from "@date-fns/tz";
import { parsePhoneNumberFromString } from "libphonenumber-js";
export const today = () =>
  format(new TZDate(Date.now(), "Europe/Dublin"), "yyyy-MM-dd");
export const day = (d: string, n = 0) =>
  format(addDays(new Date(d + "T12:00"), n), "yyyy-MM-dd");
export const days = (a: string, b: string) =>
  differenceInCalendarDays(new Date(a + "T12:00"), new Date(b + "T12:00"));
export const date = (d: string, f = "d MMM") =>
  d ? format(new Date(d + "T12:00"), f) : "—";
export const eur = (n: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100);
export const cents = (s: string) => Math.round(Number(s || 0) * 100);
export const statuses = [
  "New enquiry",
  "Contacted",
  "Site visit arranged",
  "Quote prepared",
  "Quote sent",
  "Job confirmed",
  "In progress",
  "Completed",
  "Declined",
  "Cancelled",
  "No response",
];
export const services = [
  "Bedroom painting",
  "Kitchen cabinet respraying",
  "Exterior painting",
  "Full house interior repaint",
  "Hallway and staircase painting",
  "Interior painting",
  "Commercial painting",
  "Wallpapering",
  "Other painting",
];
export const sources = [
  "Website",
  "Google Maps",
  "Referral",
  "Social media",
  "Returning customer",
  "Other",
  "Unknown",
];
export const config = {
  business: "Pro Brush Painters",
  owner: "",
  phone: "",
  logo: "/roller.svg",
  navy: "#123252",
  accent: "#f59e0b",
  services: services.join(", "),
  reviewLink: "https://g.page/r/CYXZ3gu_Ev1NEBM/review",

  first: 2,
  final: 7,
  review: 3,
  templates: {} as Record<string, string>,
};
export type Customer = {
  id: string;
  name: string;
  town: string;
  phone: string;
  email?: string;
  address?: string;
  county?: string;
  source: string;
  method?: string;
  preference?: string;
  blocked?: boolean;
  notes?: string;
  archived?: boolean;
  test?: boolean;
};
export type Job = {
  id: string;
  cid: string;
  service: string;
  description: string;
  town: string;
  status: string;
  source: string;
  channel: string;
  created: string;
  rooms?: number;
  notes?: string;
  history: string[];
  photos?: string[];
  reason?: string;
  price?: number;
  quoted?: string;
  expiry?: string;
  booked?: string;
  value?: number;
  start?: string;
  end?: string;
  done?: string;
  paid?: number;
  payDate?: string;
  request?: string;
  reviewed?: string;
  reminded?: boolean;
  stopped?: boolean;
  first?: string;
  final?: string;
  snooze?: string;
  reminderBase?: string;
};
export type Visit = {
  id: string;
  cid: string;
  jid?: string;
  title: string;
  date: string;
  time: string;
  done?: boolean;
};
export type Data = {
  customers: Customer[];
  jobs: Job[];
  visits: Visit[];
  settings: typeof config;
};
export const booked = (j: Job) =>
  ["Job confirmed", "In progress", "Completed"].includes(j.status);
export const open = (j: Job) => j.status === "Quote sent";
export const due = (j: Job, c: typeof config) =>
  open(j) && !j.stopped && !j.final && j.quoted
    ? j.snooze || day(j.reminderBase || j.quoted, j.first ? c.final : c.first)
    : "";
export const reviewDue = (j: Job, c: typeof config) =>
  j.request && !j.reviewed && !j.reminded ? day(j.request, c.review) : "";
export function seed(t: string): Data {
  const towns = [
    "Dundalk",
    "Drogheda",
    "Ardee",
    "Dundalk",
    "Dundalk",
    "Blackrock",
    "Carlingford",
    "Dunleer",
    "Navan",
    "Castlebellingham",
  ];
  const customers =
    "Rachel Adams,James Murphy,Sarah Kelly,Michael Byrne,Emma Walsh,David Clarke,Aoife Ryan,Conor Doyle,Niamh O’Brien,Patrick Flynn,Clare Hughes,Sean Lynch,Orla Martin,Liam Brennan,Laura Quinn,Mark Nolan,Eimear Reid,Brian Burke,Katie Smith,Kevin Daly,Fiona Reilly,Ian Moore,Grace Kavanagh,Adam White,Leah Collins"
      .split(",")
      .map((name, i) => ({
        name,
        id: String(i),
        town: towns[i % 10],
        county: towns[i % 10] === "Navan" ? "Meath" : "Louth",
        phone: "Demo • " + String(i + 1).padStart(3, "0"),
        email: "sample" + i + "@example.com",
        source: i === 4 ? "Website" : sources[i % 5],
      }));
  const jobs = Array.from({ length: 40 }, (_, i): Job => {
    const a = customers[i % 25],
      s =
        [
          7, 4, 4, 5, 0, 4, 5, 0, 4, 2, 1, 7, 7, 8, 7, 7, 5, 7, 7, 8, 7, 7, 10,
          7, 7,
        ][i] ?? (i % 4 === 0 ? 8 : 7);
    const age = [12, 4, 9, 7, 0, 3, 9, 0, 1, 1, 2][i] ?? (i - 6) * 2 + 8;
    const created = day(t, -age),
      quoted = day(created, i === 2 ? 2 : 1),
      price =
        ([600, 950, 1800, 2400, 0, 1250, 1600, 0, 1750][i] ??
          550 + (i % 7) * 150) * 100;
    const service = services[i % 8],
      done = i === 0 ? day(t, -1) : day(created, 9);
    const j: Job = {
      cid: a.id,
      id: "j" + i,
      service,
      description: i === 0 ? "Two-bedroom painting" : service,
      rooms: i === 0 ? 2 : undefined,
      town: a.town,
      created,
      source: a.source,
      channel: i === 4 ? "Website form" : "Phone",
      status: statuses[s],
      history: [],
    };
    if (s >= 4) Object.assign(j, { price, quoted });
    if (s === 5 || s === 7)
      Object.assign(j, {
        value: price,
        booked: day(created, 3),
        start: s === 7 ? day(done, -2) : day(t, i === 3 ? 7 : i === 6 ? 2 : 4),
      });
    if (s === 7)
      Object.assign(j, {
        done,
        end: done,
        paid: price,
        payDate: done,
        request: i ? day(done, 1) : undefined,
        reviewed: i > 11 ? day(done, 3) : undefined,
      });
    if (i === 2) j.first = day(t, -5);
    j.history = [
      created + " · Enquiry received",
      ...(j.quoted ? [quoted + " · Quote sent · " + eur(price)] : []),
      ...(j.booked ? [j.booked + " · Job confirmed"] : []),
      ...(j.done ? [done + " · Completed"] : []),
    ];
    return j;
  });
  return {
    customers,
    jobs,
    settings: config,
    visits: [
      {
        id: "v1",
        cid: "9",
        jid: "j9",
        date: t,
        time: "10:30",
        title: "Site visit",
      },
      {
        id: "v2",
        cid: "10",
        date: day(t, 1),
        time: "14:00",
        title: "Colour consultation",
      },
    ],
  };
}
export function phone(raw: string, code: string) {
  const p = parsePhoneNumberFromString(raw, {
    defaultCountry: code === "44" ? "GB" : "IE",
    extract: false,
  });
  return p?.isValid() && ["353", "44"].includes(p.countryCallingCode)
    ? String(p.number)
    : "";
}
export function link(
  number: string,
  body: string,
  whatsapp: boolean,
  ios: boolean,
) {
  if (!number.startsWith("+") || phone(number, "353") !== number) return "";
  return (
    (whatsapp
      ? "https://wa.me/" + number.slice(1) + "?text="
      : "sms:" + number + (ios ? "&" : "?") + "body=") +
    encodeURIComponent(body)
  );
}
export const sum = (jobs: Job[], key: "price" | "value" | "paid") =>
  jobs.reduce((n, j) => n + (j[key] || 0), 0);
export function metrics(jobs: Job[], from: string, to: string) {
  const inRange = (d?: string) => !!d && d >= from && d <= to;
  const leads = jobs.filter((j) => inRange(j.created)),
    quotes = jobs.filter((j) => inRange(j.quoted)),
    won = jobs.filter((j) => booked(j) && inRange(j.booked)),
    pending = quotes.filter(open);
  const rate = (a: Job[]) =>
    a.length
      ? Math.round((100 * a.filter(booked).length) / a.length) + "%"
      : "—";
  return {
    Enquiries: leads.length,
    "Quotes sent": quotes.length,
    "Jobs booked": won.length,
    Completed: jobs.filter((j) => inRange(j.done)).length,
    Declined: leads.filter((j) => j.status === "Declined").length,
    "Pending quotes": pending.length,
    Outstanding: eur(sum(pending, "price")),
    Quoted: eur(sum(quotes, "price")),
    Booked: eur(sum(won, "value")),
    Paid: eur(
      sum(
        jobs.filter((j) => inRange(j.payDate)),
        "paid",
      ),
    ),
    "Average job": won.length
      ? eur(Math.round(sum(won, "value") / won.length))
      : "—",
    "Enquiry conversion": rate(leads),
    "Quote conversion": rate(quotes),
    "Follow-ups": jobs.flatMap((j) => [j.first, j.final]).filter(inRange)
      .length,
    "Review requests": jobs.filter((j) => inRange(j.request)).length,
    "Reviews confirmed": jobs.filter((j) => inRange(j.reviewed)).length,
  };
}
