import { create } from "zustand";
import { seed, today, Job, Customer, Visit, Data, booked } from "./data";
type Session = Data & {
  route: string;
  t: string;

  quickHistory: {
    name: string;
    number: string;
    date: string;
    jid?: string;
    reviewed?: string;
  }[];
  notice: string;
  alerts: string[];
  drafts: Record<string, Record<string, string>>;
  tour: number;
  target: string;
};
export const fresh = (): Session => ({
  ...seed(today()),
  t: today(),
  route: "home",

  quickHistory: [],
  notice: "",
  alerts: [],
  drafts: {},
  tour: -1,
  target: "",
});
export const useApp = create<Session>(() => fresh());
export const set = useApp.setState,
  get = useApp.getState;
export function go(route: string, replace = false) {
  if (replace) history.replaceState(null, "", "#" + route);
  else if (location.hash !== "#" + route)
    history.pushState({ inside: true }, "", "#" + route);
  set({ route });
  window.scrollTo(0, 0);
}
let timer: ReturnType<typeof setTimeout>;
export function toast(notice: string) {
  set({ notice });
  clearTimeout(timer);
  timer = setTimeout(() => set({ notice: "" }), 3000);
}
export const uid = () => crypto.randomUUID();
function upsert<T extends { id: string }>(a: T[], v: T) {
  return [v, ...a.filter((i) => i.id !== v.id)];
}
export function saveCustomer(c: Customer) {
  set((s) => ({ customers: upsert(s.customers, c) }));
}
export function saveJob(j: Job, event: string) {
  const old = get().jobs.find((x) => x.id === j.id);
  if (!booked(j)) j = { ...j, booked: undefined };
  if (j.status !== "Completed") j = { ...j, done: undefined };
  if (old?.status !== j.status && j.status !== "Quote sent")
    j = { ...j, snooze: undefined };
  set((s) => ({
    jobs: upsert(s.jobs, {
      ...j,
      history: [...j.history, s.t + " · " + event],
    }),
  }));
}
export function saveVisit(v: Visit) {
  set((s) => ({ visits: upsert(s.visits, v) }));
}
export function simulate() {
  const { t, alerts, customers } = get(),
    id = uid(),
    cid = uid(),
    name = ["Maeve Gallagher", "Ronan Walsh", "Cara O’Neill", "Tom Kelly"][
      customers.length % 4
    ];
  saveCustomer({
    name,
    id: cid,
    town: "Dundalk",
    phone: "Demo • Web",
    source: "Google Maps",
  });
  saveJob(
    {
      id,
      cid,
      town: "Dundalk",
      source: "Google Maps",
      channel: "Website form",
      created: t,
      status: "New enquiry",
      description: "Paint the living room and kitchen",
      rooms: 2,
      service: "Interior painting",
      history: [],
    },
    "Website enquiry · " +
      new Date().toLocaleTimeString("en-IE", { timeZone: "Europe/Dublin" }),
  );
  set({ alerts: [id, ...alerts] });
  return id;
}
let backup: Session | undefined;
export function tour(step: number): void {
  if (step === 0) {
    backup ??= get();
    set(fresh());
    set({ target: simulate() });
  }
  if (step < 0 || step > 10) {
    if (backup) set(backup);
    backup = undefined;
    go(get().route, true);
    return;
  }
  const { jobs, target, t } = get(),
    j = jobs.find((v) => v.id === target);
  if (!j) return tour(-1);
  if (step === 3 && !j.quoted)
    return toast("Enter a price and mark the quote as sent first.");
  if (step === 6 && !booked(j))
    return toast("Confirm the value and start date first.");
  if (step === 7 && !j.done)
    saveJob(
      { ...j, status: "Completed", start: t, end: t, done: t },
      "Completed",
    );
  set({ tour: step });
  go(
    [
      "enquiries",
      "job/" + target,
      "quote/" + target,
      "follow",
      "message/" + target + "/3",
      "accept/" + target,
      "job/" + target,
      "job/" + target,
      "message/" + target + "/7",
      "qr",
      "reports",
    ][step],
  );
}
