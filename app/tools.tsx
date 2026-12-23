import { useState } from "react";
import { addMonths, format, getDaysInMonth } from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Globe,
  Play,
  Plus,
} from "lucide-react";
import { date, day, due, reviewDue } from "./data";
import {
  go,
  set,
  useApp,
  saveJob,
  saveVisit,
  toast,
  uid,
  tour,
  simulate,
  fresh,
} from "./store";
import { Title, Empty, Tabs, Row, Head, Form, Field } from "./ui";

function Calendar() {
  const { jobs, customers, settings: s, visits, t } = useApp(),
    [mode, pick] = useState("7 days"),
    [selected, select] = useState(t);
  const events = visits
    .filter((v) => !v.done)
    .map((v) => ({ ...v, to: "visit/" + v.id }));
  for (const j of jobs) {
    const blocked = customers.find((c) => c.id === j.cid)?.blocked;
    for (const [d, title] of [
      [j.start, "Job · " + j.description],
      [blocked ? "" : due(j, s), "Quote follow-up"],
      [blocked ? "" : reviewDue(j, s), "Review reminder"],
    ]) {
      if (
        d &&
        !j.done &&
        title?.startsWith("Job") &&
        !["Job confirmed", "In progress"].includes(j.status)
      )
        continue;
      if (d && title && !(j.done && title.startsWith("Job")))
        events.push({
          date: d,
          title,
          to: "job/" + j.id,
          time: "",
          cid: j.cid,
          id: j.id + title,
        });
    }
  }
  const shown = events
    .filter((v) =>
      mode === "Month"
        ? v.date === selected
        : v.date >= t && v.date <= day(t, mode === "Today" ? 0 : 6),
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const first = selected.slice(0, 8) + "01",
    base = new Date(first + "T12:00");
  const move = (n: number) => select(format(addMonths(base, n), "yyyy-MM-dd"));
  return (
    <>
      <Title
        action={
          <button
            className="btn primary"
            onClick={() => go("visit///" + (mode === "Month" ? selected : t))}
          >
            <Plus />
            Add
          </button>
        }
      >
        Calendar
      </Title>
      <Tabs items={["Today", "7 days", "Month"]} value={mode} onChange={pick} />
      {mode === "Month" && (
        <article>
          <div className="title">
            <button aria-label="Previous" onClick={() => move(-1)}>
              <ChevronLeft />
            </button>
            <h2>{date(selected, "MMMM yyyy")}</h2>
            <button aria-label="Next" onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center">
            {"MTWTFSS".split("").map((a, i) => (
              <small key={i}>{a}</small>
            ))}
            {Array.from({ length: getDaysInMonth(base) }, (_, i) => {
              const d = day(first, i);
              return (
                <button
                  key={d}
                  style={{
                    gridColumnStart: i
                      ? undefined
                      : ((base.getDay() + 6) % 7) + 1,
                  }}
                  className={
                    selected === d
                      ? "selected"
                      : events.some((v) => v.date === d)
                        ? "marked"
                        : ""
                  }
                  onClick={() => select(d)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </article>
      )}
      {[...new Set(shown.map((v) => v.date))].map((d) => (
        <article key={d}>
          <Head>{date(d, "EEEE, d MMMM")}</Head>
          {shown
            .filter((v) => v.date === d)
            .map((v) => (
              <Row
                key={v.id}
                to={v.to}
                icon={<CalendarDays />}
                sub={v.title}
                end={v.time}
              >
                {customers.find((c) => c.id === v.cid)?.name}
              </Row>
            ))}
        </article>
      ))}
      {!shown.length && <Empty>No scheduled items</Empty>}
    </>
  );
}
function Appointment() {
  const { visits, route, jobs, customers, t } = useApp(),
    [, id, jid, d] = route.split("/"),
    v = visits.find((v) => v.id === id),
    j = jobs.find((j) => j.id === (v?.jid || jid)),
    cid = j?.cid || v?.cid;
  return (
    <>
      <Title back>{v ? "Appointment" : "New appointment"}</Title>
      <Form
        button="Save appointment"
        save={(a) => {
          if (
            (visits.some(
              (b) =>
                b.id !== id &&
                !b.done &&
                b.date === a.date &&
                b.time === a.time,
            ) ||
              jobs.some(
                (b) =>
                  !b.done &&
                  b.start &&
                  b.start <= a.date &&
                  (b.end || b.start) >= a.date,
              )) &&
            !confirm("Another appointment or job overlaps. Save anyway?")
          )
            return false;
          saveVisit({
            id: id || uid(),
            cid: a.cid || cid!,
            jid: j?.id,
            title: a.title,
            date: a.date,
            time: a.time,
          });
          if (
            j &&
            ["Contacted", "New enquiry"].includes(j.status) &&
            a.title === "Site visit"
          )
            saveJob(
              { ...j, status: "Site visit arranged" },
              "Site visit arranged",
            );
          go("calendar");
          toast("Appointment saved");
        }}
      >
        {cid ? (
          <button
            type="button"
            className="link"
            onClick={() => go("person/" + cid)}
          >
            {customers.find((c) => c.id === cid)?.name}
          </button>
        ) : (
          <Field
            name="cid"
            label="Customer"
            options={[
              ["", "Select customer"],
              ...customers.map((c) => [c.id, c.name]),
            ]}
            required
          />
        )}
        <Field
          label="Appointment"
          name="title"
          value={v?.title || "Site visit"}
          required
        />
        <Field
          label="Date"
          name="date"
          type="date"
          value={v?.date || d || t}
          required
        />
        <Field
          label="Time"
          name="time"
          type="time"
          value={v?.time || "10:00"}
          required
        />
      </Form>
      {v && (
        <>
          {!customers.find((c) => c.id === v.cid)?.blocked && (
            <div className="actions">
              {[2, 6].map((kind) => (
                <button
                  key={kind}
                  className="btn"
                  onClick={() =>
                    go(["message", j?.id || "", kind, v.cid, v.id].join("/"))
                  }
                >
                  {kind === 2 ? "Text confirmation" : "Text reminder"}
                </button>
              ))}
            </div>
          )}
          <button
            className="btn"
            onClick={() => {
              saveVisit({ ...v, done: true });
              go("calendar");
            }}
          >
            Mark complete
          </button>
          <button
            className="btn danger"
            onClick={() => {
              set({ visits: visits.filter((a) => a.id !== id) });
              go("calendar");
            }}
          >
            Cancel appointment
          </button>
        </>
      )}
    </>
  );
}
export function Tools() {
  const { route, settings: s, customers, quickHistory: getHistory } = useApp(),
    p = route.split("/")[0];
  if (p === "calendar") return <Calendar />;
  if (p === "visit") return <Appointment />;
  if (p === "demo")
    return (
      <>
        <Title back>Demo controls</Title>
        <article>
          <p>
            Fictional data only. Changes stay in this tab until refresh. No
            messages are sent automatically.
          </p>
          <button className="btn primary" onClick={() => tour(0)}>
            <Play />
            Start guided demo
          </button>
          <button
            className="btn"
            onClick={() => {
              const id = simulate();
              go("job/" + id);
            }}
          >
            <Globe />
            Simulate website enquiry
          </button>
        </article>
        <article>
          {[
            "Reset demonstration",
            "Restore original data",
            "Clear demonstration data",
            "Clear test numbers",
          ].map((n, i) => (
            <button
              className="btn"
              key={n}
              onClick={() => {
                if (!confirm(n + "?")) return;
                const a = fresh();
                if (i === 3)
                  set({
                    drafts: {},
                    quickHistory: getHistory.map((r) => ({ ...r, number: "" })),
                    customers: customers.map((c) => ({
                      ...c,
                      phone: c.phone.startsWith("Demo •") ? c.phone : "",
                    })),
                  });
                else
                  set(
                    i === 2
                      ? { ...a, jobs: [], customers: [], visits: [] }
                      : i === 1
                        ? { ...a, settings: s }
                        : a,
                  );
                go("home");
                toast(n + " · Done");
              }}
            >
              {n}
            </button>
          ))}
        </article>
      </>
    );
  return (
    <>
      <Title back>Business settings</Title>
      <Form
        button="Save settings"
        save={(v) => {
          if (
            v.reviewLink &&
            !/^https:\/\/(?:g\.page|(?:www\.|maps\.|search\.)?google\.(?:com|ie)|maps\.app\.goo\.gl)\//i.test(
              v.reviewLink,
            )
          ) {
            toast("Use a Google review link or leave it blank for preview.");
            return false;
          }
          if (+v.first >= +v.final || !v.services.trim()) {
            toast("Check services and follow-up dates.");
            return false;
          }
          set({
            settings: {
              ...s,
              ...v,
              services: v.services
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean)
                .join(", "),
              first: +v.first,
              final: +v.final,
              review: +v.review,
            },
          });
          toast("Settings saved");
        }}
      >
        <Field
          label="Business name"
          name="business"
          required
          value={s.business}
        />
        <Field label="Owner name" name="owner" value={s.owner} />
        <Field
          label="Business telephone"
          name="phone"
          type="tel"
          value={s.phone}
        />
        <Field
          label="Preferred services (comma separated)"
          name="services"
          type="area"
          required
          value={s.services}
        />
        <details>
          <summary>Brand colours and logo</summary>
          <Field label="Primary" type="color" name="navy" value={s.navy} />
          <Field label="Accent" name="accent" type="color" value={s.accent} />
          <label>
            Logo preview
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f)
                  set({ settings: { ...s, logo: URL.createObjectURL(f) } });
              }}
            />
          </label>
        </details>
        <Field
          label="First follow-up (days)"
          name="first"
          value={s.first}
          type="number"
          min={1}
          required
        />
        <Field
          label="Final follow-up (days)"
          name="final"
          value={s.final}
          type="number"
          min={2}
          required
        />
        <Field
          label="Review reminder (days)"
          name="review"
          value={s.review}
          type="number"
          min={1}
          required
        />
        <Field
          label="Google review link"
          name="reviewLink"
          type="url"
          value={s.reviewLink}
        />
      </Form>
      <article>
        <Row to="templates">Message templates</Row>

        <Row to="demo">Demo controls</Row>
      </article>
    </>
  );
}
