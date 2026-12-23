"use client";
import { useEffect, useState, CSSProperties } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  House,
  Users,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  Star,
  ChartNoAxesCombined,
  Settings,
  Plus,
  Ellipsis,
  Bell,
  Inbox,
  UserPlus,
  FileText,
  CalendarPlus,
  X,
  MessageSquareText,
  SlidersHorizontal,
  ArrowRight,
  ChevronRight,
  CheckCheck,
  LucideIcon,
} from "lucide-react";
import {
  today,
  date,
  due,
  open,
  reviewDue,
  sum,
  eur,
  metrics,
  day,
  Job,
} from "./data";
import { go, set, useApp, get, tour } from "./store";
import { Icon, Row, Head, Title, Empty } from "./ui";
import { Records } from "./records";
import { Tools } from "./tools";
import { Messages } from "./messages";
import { QuickReview, startQuickReview } from "./quick";
import { Reports } from "./reports";
type Nav = [string, string, LucideIcon];
const home: Nav = ["home", "Home", House],
  people: Nav = ["customers", "Customers", Users],
  jobsNav: Nav = ["jobs", "Jobs", BriefcaseBusiness],
  calendar: Nav = ["calendar", "Calendar", CalendarDays],
  follow: Nav = ["follow", "Follow-ups", Clock3],
  reviews: Nav = ["reviews", "Reviews", Star],
  reports: Nav = ["reports", "Reports", ChartNoAxesCombined],
  more: Nav = ["more", "More", Ellipsis],
  demo: Nav = ["demo", "Demo controls", SlidersHorizontal],
  settings: Nav = ["settings", "Business settings", Settings],
  extras: Nav[] = [
    ["templates", "Message templates", MessageSquareText],
    settings,

    demo,
  ],
  menu = [follow, reviews, calendar, reports, ...extras],
  add: Nav[] = [
    ["enquiry", "New enquiry", Inbox],
    ["customer", "New customer", UserPlus],
    ["quote", "New quotation", FileText],
    ["editjob", "New job", BriefcaseBusiness],
    ["visit", "New appointment", CalendarPlus],
  ];
function Home() {
  const { jobs, customers, t, settings, visits, drafts } = useApp();
  const allowed = (j: Job) => !customers.find((c) => c.id === j.cid)?.blocked;
  const pending = jobs.filter(open),
    m = metrics(jobs, t.slice(0, 8) + "01", t);
  const n = jobs.filter((j) => j.status === "New enquiry").length,
    f = pending.filter(
      (j) => allowed(j) && due(j, settings) && due(j, settings) <= t,
    ).length,
    r = jobs.filter(
      (j) =>
        allowed(j) &&
        j.done &&
        (!j.request || (reviewDue(j, settings) && reviewDue(j, settings) <= t)),
    ).length;
  const agenda = [
    ...visits
      .filter((v) => !v.done)
      .map((v) => ({ ...v, to: "visit/" + v.id })),
    ...jobs
      .filter(
        (j) => j.start && ["Job confirmed", "In progress"].includes(j.status),
      )
      .map((j) => ({
        date: j.start!,
        cid: j.cid,
        time: "",
        to: "job/" + j.id,
        title: j.description,
      })),
  ]
    .filter((v) => v.date >= t)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const recent = [...jobs].sort((a, b) =>
    (b.history.at(-1) || "")
      .slice(0, 10)
      .localeCompare((a.history.at(-1) || "").slice(0, 10)),
  );
  const customer = (cid: string) => customers.find((c) => c.id === cid)!;
  return (
    <>
      <div className="today">
        <h1>Today</h1>
        <span>{date(t, "EEEE, d MMMM")}</span>
      </div>
      <div className="quick-actions">
        <button onClick={() => startQuickReview()}>
          <Star />
          {Object.keys(drafts.quick || {}).length
            ? "Resume review"
            : "Quick review"}
        </button>
        <button onClick={() => go("enquiry")}>
          <Inbox />
          New enquiry
        </button>
        <button onClick={() => go("quote")}>
          <FileText />
          Record quote
        </button>
      </div>
      <div className="dashboard">
        <article className="priorities">
          <Row to="enquiries" icon={<Icon i={Inbox} color="blue" />}>
            {n} new {n === 1 ? "enquiry" : "enquiries"}
          </Row>
          <Row to="follow" icon={<Icon i={Clock3} color="amber" />}>
            {f} quote{f !== 1 ? "s" : ""} to follow up
          </Row>
          <Row to="reviews" icon={<Icon i={Star} color="green" />}>
            {r} review request{r !== 1 ? "s" : ""}
          </Row>
        </article>
        <section className="balance">
          <div>
            <FileText />
            Outstanding quotes
          </div>
          <strong>{eur(sum(pending, "price"))}</strong>
          <p>
            Awaiting replies from {new Set(pending.map((j) => j.cid)).size}{" "}
            customer{new Set(pending.map((j) => j.cid)).size !== 1 ? "s" : ""}
          </p>
          <button onClick={() => go("follow")}>
            View follow-ups <ArrowRight />
          </button>
        </section>
        <article className="schedule">
          <Head to="calendar" label="Calendar">
            Coming up
          </Head>
          {agenda.slice(0, 4).map((v) => (
            <Row
              key={v.to}
              to={v.to}
              icon={
                <span className="stamp">
                  {date(v.date, "MMM")}
                  <b>{date(v.date, "d")}</b>
                </span>
              }
              sub={v.title + " · " + customer(v.cid).town}
              end={
                <span className="when">
                  {v.date === t
                    ? "Today"
                    : v.date === day(t, 1)
                      ? "Tomorrow"
                      : date(v.date, "EEE")}
                  <small>{v.time}</small>
                </span>
              }
            >
              {customer(v.cid).name}
            </Row>
          ))}
          {!agenda.length && <Empty>No appointments scheduled.</Empty>}
        </article>
        <article className="month">
          <Head to="reports" label="Report">
            This month
          </Head>
          <div className="stats">
            {["Enquiries", "Jobs booked", "Paid"].map((k) => (
              <div key={k}>
                {k}
                <strong>{m[k as keyof typeof m]}</strong>
              </div>
            ))}
          </div>
        </article>
        <article className="activity">
          <Head to="activity">Recent activity</Head>
          <Activity list={recent.slice(0, 3)} />
        </article>
      </div>
    </>
  );
}
function Activity({ list }: { list: Job[] }) {
  const { customers } = useApp();
  return list.length ? (
    <>
      {list.map((j) => {
        const item = j.history.at(-1) || "";
        return (
          <Row
            key={j.id}
            to={"job/" + j.id}
            icon={
              <Icon i={j.done ? CheckCheck : j.quoted ? FileText : Inbox} />
            }
            sub={item.slice(13)}
            end={<small>{date(item.slice(0, 10))}</small>}
          >
            {customers.find((c) => c.id === j.cid)?.name}
          </Row>
        );
      })}
    </>
  ) : (
    <Empty />
  );
}
function Screen() {
  const { route, jobs, alerts } = useApp(),
    [p] = route.split("/");
  if (p === "home") return <Home />;
  if (p === "more")
    return (
      <>
        <Title>More</Title>
        <article>
          {menu.map(([to, name, I]) => (
            <Row key={to} to={to} icon={<I />}>
              {name}
            </Row>
          ))}
        </article>
      </>
    );
  if (["notifications", "activity"].includes(p))
    return (
      <>
        <Title back>
          {p === "activity" ? "Recent activity" : "Notifications"}
        </Title>
        <article>
          {p === "notifications" && (
            <>
              <Row to="follow" icon={<Clock3 />}>
                Quote reminders
              </Row>
              <Row to="reviews" icon={<Star />}>
                Review requests
              </Row>
              <Head>Website enquiries</Head>
            </>
          )}
          <Activity
            list={
              p === "activity"
                ? jobs
                : jobs.filter((j) => alerts.includes(j.id))
            }
          />
        </article>
      </>
    );
  if (p === "quick") return <QuickReview />;
  if (p === "reports" || p === "marketing") return <Reports />;
  if (["templates", "message", "reviews", "qr"].includes(p))
    return <Messages />;
  if (["settings", "demo", "calendar", "visit"].includes(p)) return <Tools />;
  return <Records />;
}
const steps = [
  "Open the new website enquiry",
  "Check the customer and service",
  "Enter your price and mark as sent",
  "Your reminder is under Upcoming",
  "Preview a follow-up",
  "Confirm the agreed value and date",
  "Check the booking",
  "The job is now complete",
  "Prepare the review request",
  "Show the customer the QR",
  "Check your updated report",
];
export default function Page() {
  const { route, settings: s, notice, tour: step, alerts } = useApp(),
    [ready, readySet] = useState(false),
    [sheet, show] = useState(false),
    [offline, off] = useState(false);
  useEffect(() => {
    function sync() {
      set({ route: location.hash.slice(1) || "home", t: today() });
      off(!navigator.onLine);
      show(false);
    }
    queueMicrotask(() => {
      sync();
      readySet(true);
    });
    const id = setInterval(() => set({ t: today() }), 30000);
    const events = ["hashchange", "online", "offline", "pageshow", "focus"];
    events.forEach((e) => window.addEventListener(e, sync));
    return () => {
      clearInterval(id);
      events.forEach((e) => window.removeEventListener(e, sync));
    };
  }, []);
  if (!ready) return null;
  const active = route.split("/")[0];
  const section = ["customer", "person", "import"].includes(active)
    ? "customers"
    : [
          "job",
          "editjob",
          "complete",
          "accept",
          "decline",
          "enquiries",
          "quote",
          "enquiry",
        ].includes(active)
      ? "jobs"
      : active;
  function nav([to, name, I]: Nav) {
    return (
      <button
        key={to}
        className={
          section === to
            ? "active"
            : to === "more" && !["home", "customers", "jobs"].includes(section)
              ? "mobileActive"
              : ""
        }
        onClick={() => go(to)}
      >
        <I />
        {name}
      </button>
    );
  }
  const brand = (
    <button className="brand" onClick={() => go("home")}>
      <span style={{ backgroundImage: "url(" + s.logo + ")" }} />
      <b>
        Pro <em>Brush</em> <span>Manager</span>
      </b>
    </button>
  );
  const plus = (
    <button className="add" aria-label="Add" onClick={() => show(true)}>
      <Plus />
      <span>New</span>
    </button>
  );
  return (
    <div
      className="shell"
      style={{ "--navy": s.navy, "--gold": s.accent } as CSSProperties}
    >
      <aside>
        {brand}
        <div className="navset">
          {[home, people, jobsNav, calendar].map(nav)}
        </div>
        <div className="navset">
          {[follow, reviews, reports, more].map(nav)}
        </div>
        <div className="navset mt-auto">{[demo, settings].map(nav)}</div>
      </aside>
      <main>
        <header>
          {brand}
          <div className="tools">
            <button className="demo" onClick={() => go("demo")}>
              Demo
            </button>
            <button
              className="bell"
              aria-label="Notifications"
              onClick={() => go("notifications")}
            >
              <Bell />
              {(alerts.length > 0 ||
                get().jobs.some((j) => due(j, s) && due(j, s) <= get().t)) && (
                <i />
              )}
            </button>
            {plus}
          </div>
        </header>
        {offline && (
          <p>
            Offline · You can keep working here. Refreshing needs internet and
            resets the demo.
          </p>
        )}
        {step >= 0 && (
          <div className="tour">
            <span>
              {step + 1}/11 · {steps[step]}
            </span>
            <button onClick={() => tour(step + 1)}>
              {step === 10 ? "Finish" : "Next"}
              <ChevronRight />
            </button>
            <button onClick={() => tour(0)}>Restart</button>
            <button aria-label="Exit tour" onClick={() => tour(-1)}>
              <X />
            </button>
          </div>
        )}
        <div
          key={route}
          className={"content " + (active === "home" ? "home" : "")}
        >
          <Screen />
        </div>
      </main>
      <nav>
        {nav(home)}
        {nav(people)}
        {plus}
        {nav(jobsNav)}
        {nav(more)}
      </nav>
      <Dialog.Root open={sheet} onOpenChange={show}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content aria-describedby={undefined} className="sheet">
            <div className="title">
              <Dialog.Title>Add</Dialog.Title>
              <Dialog.Close aria-label="Close">
                <X />
              </Dialog.Close>
            </div>
            {add.map(([to, name, I]) => (
              <Row
                key={to}
                to={() => {
                  show(false);
                  go(to);
                }}
                icon={<Icon i={I} />}
              >
                {name}
              </Row>
            ))}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </div>
  );
}
