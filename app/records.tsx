import { readContact } from "./contact";
import { ClipboardPaste } from "lucide-react";
import { useState } from "react";
import {
  Inbox as InboxIcon,
  Search,
  Plus,
  ContactRound,
  Phone,
  Globe,
  Clock3,
  FilePenLine,
  CalendarPlus,
  MessageSquare,
  Star,
} from "lucide-react";
import { z } from "zod";

import {
  Customer,
  Job,
  statuses,
  sources,
  open,
  booked,
  date,
  days,
  day,
  due,
  eur,
  cents,
  phone,
} from "./data";
import {
  go,
  useApp,
  saveCustomer,
  saveJob,
  simulate,
  toast,
  uid,
  get,
} from "./store";
import {
  Row,
  Head,
  Title,
  Empty,
  Tabs,
  JobRow,
  Form,
  Field,
  Avatar,
  Badge,
  removeCustomer,
} from "./ui";
export function Picker({
  onPick,
}: {
  onPick: (name: string, num: string) => void;
}) {
  const [hint, show] = useState(""),
    [numbers, setNumbers] = useState<string[]>([]),
    [name, setName] = useState("");
  const [manual, manualSet] = useState(false);
  const [denied, setDenied] = useState(false);
  const api = (
    navigator as Navigator & {
      contacts?: {
        select: (
          fields: string[],
          options: { multiple: false },
        ) => Promise<{ name?: string[]; tel?: string[] }[]>;
      };
    }
  ).contacts;
  const native =
    window.isSecureContext &&
    window.top === window.self &&
    typeof api?.select === "function";
  function fill(name: string, numbers: string[]) {
    setNumbers([]);
    show("");
    manualSet(false);
    if (numbers.length <= 1) {
      onPick(name, numbers[0] || "");
      return;
    }
    setName(name);
    setNumbers(numbers);
  }
  function parse(raw: string, file = false) {
    try {
      const result = readContact(raw, file);
      fill(result.name, result.numbers);
    } catch (e) {
      show(e instanceof Error ? e.message : "Enter the number below.");
      setNumbers([]);
    }
  }
  async function paste() {
    try {
      parse(await navigator.clipboard.readText());
    } catch {
      manualSet(true);
      show("Press and hold in the box, then choose Paste.");
    }
  }
  async function pick() {
    if (!native || !api) return;
    try {
      const [c] = await api.select(["name", "tel"], { multiple: false });
      if (c) fill(c.name?.[0] || "", [...new Set(c.tel || [])]);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setDenied(true);
      show(
        "Contacts unavailable. Copy a number from Recents and tap Paste contact.",
      );
    }
  }
  return (
    <>
      <div className="actions">
        {native && (
          <button className="btn" onClick={pick}>
            <ContactRound />
            Choose a contact
          </button>
        )}
        <button className="btn" onClick={paste}>
          <ClipboardPaste />
          Paste contact
        </button>
        {(!native || denied) && (
          <button
            className="btn"
            onClick={() => document.getElementById("contact-file")?.click()}
          >
            <ContactRound />
            Contact file
          </button>
        )}
      </div>
      {(!native || denied) && (
        <p>
          Copy a number from recent calls or a name and number from Contacts,
          then tap Paste contact.
        </p>
      )}
      <input
        hidden
        id="contact-file"
        type="file"
        accept=".vcf,text/vcard,text/x-vcard"
        onChange={async (e) => {
          const f = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (!f) return;
          if (f.size > 5000000)
            return show("Choose a single .vcf contact file.");
          try {
            parse(await f.text(), true);
          } catch {
            show("Couldn’t read this file. Try pasting a number.");
          }
        }}
      />
      {hint && <p role="status">{hint}</p>}
      {manual && (
        <label>
          Paste contact details
          <input
            autoComplete="off"
            onPaste={(e) => {
              e.preventDefault();
              parse(e.clipboardData.getData("text/plain"));
            }}
          />
        </label>
      )}
      {numbers.length > 0 && (
        <article>
          <h2>Choose a number {name && "for " + name}</h2>
          {numbers.map((n) => (
            <button key={n} className="btn" onClick={() => fill(name, [n])}>
              {n}
            </button>
          ))}
        </article>
      )}
    </>
  );
}
function Directory({ people, initial }: { people: boolean; initial: string }) {
  const { customers, jobs, drafts, route } = useApp(),
    [q, query] = useState(drafts[route]?.q || ""),
    [f, filter] = useState(drafts[route]?.f || initial);
  function update(q: string, f: string) {
    query(q);
    filter(f);
    get().drafts[route] = { q, f };
  }
  const list = customers.filter(
    (c) =>
      Boolean(c.archived) === (f === "Archived") &&
      [c.name, c.town, c.phone]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const match = (j: Job) =>
    f === "Active"
      ? !["Completed", "Declined", "Cancelled", "No response"].includes(
          j.status,
        )
      : f === "Quoted"
        ? open(j) || j.status === "Quote prepared"
        : f === "Awaiting response"
          ? open(j)
          : f === "Confirmed"
            ? j.status === "Job confirmed"
            : f === "All" || j.status === f;
  const result = people
    ? list.flatMap((c) => {
        const j =
          (f === "All"
            ? jobs.find((j) => j.cid === c.id && j.status === "Job confirmed")
            : undefined) ??
          jobs.find((j) => j.cid === c.id && (f === "Archived" || match(j)));
        return !j && !["All", "Archived"].includes(f)
          ? []
          : [
              <Row
                key={c.id}
                icon={<Avatar c={c} />}
                sub={c.town + (c.test ? " · Imported" : "")}
                to={"person/" + c.id}
                end={j && <Badge>{j.status}</Badge>}
              >
                {c.name}
              </Row>,
            ];
      })
    : jobs
        .filter(
          (j) =>
            match(j) &&
            ((j.description + " " + j.service)
              .toLowerCase()
              .includes(q.toLowerCase()) ||
              list.some((c) => c.id === j.cid)),
        )
        .map((j) => <JobRow key={j.id} j={j} />);
  return (
    <>
      <Title>
        {people
          ? "Customers"
          : initial === "New enquiry"
            ? "Enquiries"
            : "Jobs"}
      </Title>
      <div className="directory">
        <div className="search">
          <Search />
          <input
            aria-label="Search"
            placeholder={people ? "Search customers" : "Search jobs"}
            value={q}
            onChange={(e) => update(e.target.value, f)}
          />
        </div>
        <div className="actions">
          {!people && (
            <button className="btn" onClick={() => go("enquiry")}>
              <InboxIcon />
              New enquiry
            </button>
          )}
          <button
            className="btn primary"
            onClick={() => go(people ? "customer" : "editjob")}
          >
            <Plus />
            {people ? "Add customer" : "New job"}
          </button>
        </div>
      </div>
      {initial === "New enquiry" && (
        <button
          className="btn"
          onClick={() => {
            simulate();
            update("", "New enquiry");
            toast("Website enquiry received");
          }}
        >
          <Globe />
          Simulate website enquiry
        </button>
      )}
      <div className="filters">
        <Tabs
          items={
            people
              ? ["All", "New", "Quoted", "Booked"]
              : ["All", "Active", "Quoted", "Done"]
          }
          value={
            f === "New enquiry"
              ? "New"
              : f === "Confirmed"
                ? "Booked"
                : f === "Completed"
                  ? "Done"
                  : f
          }
          onChange={(v) =>
            update(
              q,
              v === "New"
                ? "New enquiry"
                : v === "Booked"
                  ? "Confirmed"
                  : v === "Done"
                    ? "Completed"
                    : v,
            )
          }
        />
        <select
          aria-label="Filter status"
          value={f}
          onChange={(e) => update(q, e.target.value)}
        >
          {[
            "All",
            "Active",
            "New enquiry",
            "Contacted",
            "Quoted",
            "Awaiting response",
            "Confirmed",
            "Completed",
            "Declined",
            "Site visit arranged",
            "Quote prepared",
            "Quote sent",
            "In progress",
            "No response",
            "Cancelled",
            ...(people ? ["Archived"] : []),
          ].map((i) => (
            <option key={i} value={i}>
              {i === "All"
                ? "All " + (people ? "customers" : "jobs")
                : i === "Confirmed"
                  ? "Booked"
                  : i}
            </option>
          ))}
        </select>
      </div>
      <article>{result.length ? result : <Empty>No matches</Empty>}</article>
    </>
  );
}
function ContactForm({ c, enquiry }: { c?: Customer; enquiry: boolean }) {
  const { settings: s, t, route, customers } = useApp(),
    [picked, pick] = useState(["", ""]),
    [error, setError] = useState("");
  const compact = !c;
  const town = <Field label="Town" name="town" value={c?.town} />;
  return (
    <>
      <Title back>
        {c ? "Edit customer" : enquiry ? "New enquiry" : "Add customer"}
      </Title>
      {!c && (
        <Picker
          onPick={(name, num) => {
            const existing = get().drafts[route] || {};
            get().drafts[route] = {
              ...existing,
              name: name || existing.name || "",
              phone: num,
              cid: "",
            };
            setError("");
            pick([name, num, String(Date.now())]);
          }}
        />
      )}
      <Form
        key={picked.join()}
        button={enquiry ? "Save enquiry" : "Save customer"}
        save={(v) => {
          const test = !!(picked[1] || c?.test),
            id = c?.id || uid(),
            name = (compact ? v.name : v.first + " " + v.last).trim();
          if (
            !v.cid &&
            (!z.string().min(1).safeParse(name).success ||
              (v.phone && !phone(v.phone, "353")))
          ) {
            setError(
              !name
                ? "Enter a name."
                : "Check the phone number. Include +44 for UK numbers.",
            );
            document
              .querySelector<HTMLInputElement>(
                !name
                  ? compact
                    ? 'input[name="name"]'
                    : 'input[name="first"]'
                  : 'input[name="phone"]',
              )
              ?.focus();
            return false;
          }
          const person = customers.find((a) => a.id === v.cid) ?? {
            ...c,
            id,
            name,
            town: v.town.trim(),
            phone: v.phone,
            email: v.email,
            county: v.county,
            address: v.address,
            notes: v.notes,
            source: v.source,
            blocked: v.blocked === "on",
            method: v.method,
            preference: v.preference,
            test,
          };
          if (!v.cid) saveCustomer(person);
          if (enquiry) {
            const jid = uid();
            saveJob(
              {
                cid: person.id,
                id: jid,
                status: statuses[0],
                source: v.source,
                channel: v.channel,
                description: v.description || v.service,
                service: v.service,
                town: person.town,
                created: t,
                history: [],
              },
              "Enquiry received",
            );
            go("job/" + jid);
          } else go("person/" + person.id);
        }}
      >
        {enquiry && (
          <Field
            label="Customer"
            name="cid"
            options={[
              ["", "Enter new customer below"],
              ...customers.map((c) => [c.id, c.name]),
            ]}
          />
        )}
        {compact ? (
          <Field
            label="Name"
            name="name"
            required={!enquiry}
            value={picked[0]}
          />
        ) : (
          <>
            {" "}
            <Field
              label="First name"
              name="first"
              required={!enquiry}
              value={(c?.name || picked[0]).split(" ")[0]}
            />
            <Field
              label="Last name"
              name="last"
              value={(c?.name || picked[0]).split(" ").slice(1).join(" ")}
            />
          </>
        )}
        <Field
          label="Phone"
          type="tel"
          placeholder="Enter or paste number"
          name="phone"
          value={c?.phone.startsWith("Demo") ? "" : c?.phone || picked[1]}
        />
        {error && <p role="alert">{error}</p>}
        {!compact && town}
        {enquiry && (
          <Field
            label="Service"
            name="service"
            options={s.services.split(", ")}
          />
        )}
        <details>
          <summary>Optional details</summary>
          {compact && town}
          {enquiry && (
            <>
              <Field label="Job description" name="description" />
              <Field
                label="Received via"
                name="channel"
                options={[
                  "Phone",
                  "Website form",
                  "WhatsApp",
                  "Email",
                  "In person",
                ]}
              />
            </>
          )}
          <Field
            label="Source"
            name="source"
            value={c?.source || "Unknown"}
            options={sources}
          />
          <Field label="Email" name="email" type="email" value={c?.email} />
          <Field label="County" name="county" value={c?.county || "Louth"} />
          <Field label="Address" name="address" value={c?.address} />
          <Field
            label="Contact method"
            name="method"
            options={["Phone", "SMS", "WhatsApp", "Email"]}
            value={c?.method}
          />
          <Field
            label="Communication preferences"
            name="preference"
            value={c?.preference}
          />
          <Field
            label="Do not contact"
            name="blocked"
            type="checkbox"
            value={c?.blocked ? "on" : ""}
          />
          <Field label="Notes" type="area" name="notes" value={c?.notes} />
        </details>
      </Form>
    </>
  );
}
function WorkForm({ j, c, kind }: { j?: Job; c?: Customer; kind: string }) {
  const { customers, t, settings: s } = useApp(),
    quote = kind === "quote",
    accept = kind === "accept",
    complete = kind === "complete";
  const [status, change] = useState(
    kind === "decline"
      ? "Declined"
      : get().drafts[get().route]?.status || j?.status || statuses[0],
  );
  const heading =
    kind === "decline"
      ? "Decline quote"
      : quote
        ? j?.quoted
          ? "Revise quote"
          : "New quotation"
        : accept
          ? "Confirm job"
          : complete
            ? "Complete job"
            : j
              ? "Edit job"
              : "New job";
  return (
    <>
      <Title back>{heading}</Title>
      {!customers.length ? (
        <button className="btn" onClick={() => go("customer")}>
          Add customer first
        </button>
      ) : (
        <Form
          button={
            kind === "decline"
              ? "Confirm decline"
              : quote
                ? "Mark quote as sent"
                : accept
                  ? "Confirm job"
                  : complete
                    ? "Mark completed"
                    : "Save job"
          }
          save={(v) => {
            const owner = customers.find((a) => a.id === (v.cid || c?.id))!,
              id = j?.id || uid();
            const state = quote
              ? "Quote sent"
              : accept
                ? "Job confirmed"
                : complete
                  ? "Completed"
                  : v.status;
            const work: Job = {
              created: t,
              history: [],
              source: owner.source,
              channel: "Phone",
              ...j,
              id,
              cid: owner.id,
              status: state,
              description: v.description || j?.description || v.service,
              service: v.service || j?.service || "",
              town: v.town || j?.town || owner.town,
              notes: v.notes ?? j?.notes,
              rooms: v.rooms ? +v.rooms : j?.rooms,
            };

            if (quote || v.price) {
              work.price = cents(v.price);
              work.expiry = v.expiry;
              if (!quote && j?.price && j.price !== work.price && j.quoted) {
                toast("Use Revise quote to change a sent price.");
                return false;
              }
              if (state !== "Quote prepared") {
                work.quoted = v.quoted || j?.quoted || t;
                work.reminderBase = j?.reminderBase || j?.quoted || work.quoted;
                if (!j?.quoted || v.reset) {
                  work.reminderBase = work.quoted;
                  work.first = work.final = work.snooze = undefined;
                  work.stopped = false;
                }
              }
            }
            if ((open(work) || state === "Quote prepared") && !work.price) {
              toast("Enter a quotation amount.");
              return false;
            }
            if (booked(work)) {
              if (!v.value && !j?.value) {
                toast("Confirm the agreed job value.");
                return false;
              }
              work.booked = j?.booked || t;
              work.value = v.value ? cents(v.value) : j?.value;
              work.start = v.start ?? j?.start;
              work.end = v.end ?? j?.end;
            }
            if (state === "Completed") work.done = v.done || j?.done || t;
            if (v.paid !== undefined) {
              work.paid = cents(v.paid);
              work.payDate = work.paid ? v.payDate || t : undefined;
            }
            if (state === "Declined") work.reason = v.reason;
            else work.reason = undefined;
            if (
              work.start &&
              j?.start !== work.start &&
              get().jobs.some(
                (other) =>
                  other.id !== id &&
                  booked(other) &&
                  !other.done &&
                  other.start &&
                  other.start <= (work.end || work.start!) &&
                  (other.end || other.start) >= work.start!,
              ) &&
              !confirm("Another job overlaps these dates. Book anyway?")
            )
              return false;
            if (
              (work.start && work.end && work.start > work.end) ||
              (work.expiry && work.quoted && work.expiry < work.quoted)
            ) {
              toast("Check the order of the dates.");
              return false;
            }
            saveJob(
              work,
              (quote && j?.quoted ? "Quote revised" : state) +
                (work.price && quote ? " · " + eur(work.price) : ""),
            );
            go("job/" + id);
          }}
        >
          {c ? (
            <h2>
              {c.name} · {c.town}
            </h2>
          ) : (
            <Field
              label="Customer"
              name="cid"
              required
              options={[
                ["", "Select customer"],
                ...customers
                  .filter((c) => !c.archived)
                  .map((c) => [c.id, c.name]),
              ]}
            />
          )}
          {kind === "decline" ? (
            <p>{j?.description}</p>
          ) : !accept && !complete ? (
            <>
              <Field
                label="Service"
                name="service"
                value={j?.service}
                options={Array.from(
                  new Set([
                    ...(j ? [j.service] : []),
                    ...s.services.split(", "),
                  ]),
                )}
              />
              {!quote && (
                <>
                  {" "}
                  <Field
                    label="Job description"
                    name="description"
                    value={j?.description}
                  />
                  <Field
                    label="Location"
                    name="town"
                    value={j?.town || c?.town}
                  />
                </>
              )}
              {!quote && (
                <>
                  <Field
                    label="Rooms"
                    name="rooms"
                    type="number"
                    min={1}
                    value={j?.rooms}
                  />
                  <label>
                    Status
                    <select
                      name="status"
                      value={status}
                      onChange={(e) => change(e.target.value)}
                    >
                      {statuses.map((i) => (
                        <option key={i} value={i}>
                          {i === "Job confirmed" ? "Booked" : i}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </>
          ) : (
            <p>
              {j?.description} · {j?.price && eur(j.price)}
            </p>
          )}
          {(quote || (status.startsWith("Quote") && !accept)) && (
            <>
              <Field
                label="Quote amount (€)"
                name="price"
                type="number"
                min={0.01}
                required
                value={j?.price && j.price / 100}
              />
              <details>
                <summary>Dates and details</summary>
                {quote && (
                  <>
                    {" "}
                    <Field
                      label="Job description"
                      name="description"
                      value={j?.description}
                    />
                    <Field
                      label="Location"
                      name="town"
                      value={j?.town || c?.town}
                    />
                    <Field
                      name="notes"
                      label="Notes"
                      type="area"
                      value={j?.notes}
                    />
                  </>
                )}
                <Field
                  label="Quote date"
                  name="quoted"
                  type="date"
                  required
                  value={quote ? t : j?.quoted || t}
                  max={t}
                />
                <Field
                  label="Expiry date (optional)"
                  name="expiry"
                  type="date"
                  value={j?.expiry}
                />
              </details>
              {j?.quoted && (
                <Field
                  label="Reset reminder schedule"
                  name="reset"
                  type="checkbox"
                />
              )}
            </>
          )}
          {!quote &&
            (accept ||
              ["Job confirmed", "Completed", "In progress"].includes(
                status,
              )) && (
              <>
                <Field
                  label="Agreed value (€)"
                  name="value"
                  required
                  type="number"
                  min={0.01}
                  value={
                    j?.value
                      ? j.value / 100
                      : j?.price
                        ? j.price / 100
                        : undefined
                  }
                />
                <Field
                  label="Start date"
                  required={accept || status === "Job confirmed"}
                  name="start"
                  type="date"
                  value={j?.start}
                />
                <Field label="End date" name="end" type="date" value={j?.end} />
              </>
            )}
          {(complete || status === "Completed") && (
            <Field
              label="Completion date"
              name="done"
              type="date"
              max={t}
              value={j?.done || t}
            />
          )}
          {!quote && !accept && kind !== "decline" && (
            <>
              <Field
                label="Amount received (€)"
                name="paid"
                type="number"
                min={0}
                value={(j?.paid || 0) / 100}
              />
              <Field
                label="Payment date"
                name="payDate"
                type="date"
                max={t}
                value={j?.payDate || t}
              />
            </>
          )}
          {status === "Declined" && (
            <Field
              name="reason"
              label="Reason (optional)"
              value={j?.reason}
              options={[
                "",
                "Price",
                "Availability",
                "Timing",
                "Customer changed plans",
                "Customer chose another painter",
                "Unable to contact",
                "Unknown",
                "Other",
              ]}
            />
          )}
          {!quote && (
            <Field name="notes" label="Notes" type="area" value={j?.notes} />
          )}
        </Form>
      )}
    </>
  );
}
function Follow() {
  const { jobs, settings: s, t, customers } = useApp();
  const canFollow = (j: Job) => !customers.find((c) => c.id === j.cid)?.blocked;
  const groups = ["Overdue", "Due today", "Upcoming", "Snoozed", "Completed"];
  return (
    <>
      <Title back>Follow-ups</Title>
      {groups.map((label, i) => {
        const list = jobs.filter((j) => {
          if (i !== 4 && !canFollow(j)) return false;
          const d = due(j, s);
          return i === 4
            ? j.final || j.first || j.stopped
            : d &&
                (j.snooze && d > t
                  ? i === 3
                  : d < t
                    ? i === 0
                    : d === t
                      ? i === 1
                      : i === 2);
        });
        return list.length ? (
          <article key={label}>
            <Head>{label}</Head>
            {list.map((j) => (
              <Row
                to={"job/" + j.id}
                key={j.id}
                icon={<IconClock />}
                sub={
                  <>
                    {j.description} · {days(t, j.quoted!)} days since quote
                    <br />
                    {i === 4
                      ? j.stopped
                        ? "Closed"
                        : "Contact recorded"
                      : (j.first ? "Final" : "First") +
                        " follow-up · " +
                        date(due(j, s))}
                  </>
                }
                end={eur(j.price || 0)}
              >
                {get().customers.find((c) => c.id === j.cid)?.name}
              </Row>
            ))}
          </article>
        ) : null;
      })}
      {!jobs.some((j) => canFollow(j) && due(j, s)) && (
        <Empty>No pending follow-ups</Empty>
      )}
    </>
  );
}
function IconClock() {
  return (
    <span className="ico amber">
      <Clock3 />
    </span>
  );
}
function Details({ c, j }: { c: Customer; j?: Job }) {
  const { jobs, settings: s, t } = useApp();
  const number = phone(c.phone, "353");
  const list = jobs.filter((a) => a.cid === c.id),
    d = j && due(j, s);
  const update = (v: Partial<Job>, note: string) => {
    saveJob({ ...j!, ...v }, note);
    toast(note);
  };
  return (
    <>
      <Title
        back
        action={
          <button
            aria-label="Edit"
            onClick={() => go(j ? "editjob/" + j.id : "customer/" + c.id)}
          >
            <FilePenLine />
          </button>
        }
      >
        {j ? (open(j) ? "Quote" : "Job details") : "Customer"}
      </Title>
      <article>
        <Row
          icon={<Avatar c={c} />}
          to={j ? "person/" + c.id : "customer/" + c.id}
          sub={c.town + (c.test ? " · Imported" : "")}
          end={j && <Badge>{j.status}</Badge>}
        >
          {c.name}
        </Row>
        {j ? (
          <>
            <h2>{j.description}</h2>
            <p>
              {j.town} · {j.channel} · {j.source}
            </p>
            {j.notes && <p>{j.notes}</p>}
            {(j.value || j.price) && (
              <div className="amount">
                {booked(j) ? "Booked value" : "Quote amount"}
                <strong>{eur(booked(j) ? j.value! : j.price!)}</strong>
                {j.quoted && (
                  <small>
                    Quoted {date(j.quoted)}
                    {j.expiry && " · Expires " + date(j.expiry)}
                  </small>
                )}
              </div>
            )}
            {booked(j) && (
              <p>
                {j.done
                  ? "Completed " + date(j.done)
                  : "Start " + date(j.start || "")}{" "}
                · {eur(j.paid || 0)} received ·{" "}
                {(j.paid || 0) >= j.value!
                  ? "Paid"
                  : j.paid
                    ? "Part paid"
                    : "Unpaid"}
              </p>
            )}
            {j.reason && <p>{j.reason}</p>}
          </>
        ) : (
          <>
            <p>
              {[
                c.phone,
                c.email,
                c.address,
                c.county,
                c.source,
                c.method,
                c.preference,
                c.notes,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <button
              className="btn primary"
              onClick={() => go("editjob//" + c.id)}
            >
              <Plus />
              Add job
            </button>
            <button className="btn" onClick={() => go("customer/" + c.id)}>
              Edit details or notes
            </button>
          </>
        )}
        {c.blocked ? (
          <p>Do not contact</p>
        ) : (
          <div className="actions">
            {number ? (
              <a className="btn" href={"tel:" + number}>
                <Phone />
                Call
              </a>
            ) : (
              <button className="btn" onClick={() => go("number/" + c.id)}>
                Add number
              </button>
            )}
            <button
              className="btn"
              onClick={() =>
                go(
                  "message/" +
                    (j?.id || "") +
                    "/" +
                    (j?.done ? 9 : j && booked(j) ? 5 : 0) +
                    "/" +
                    c.id,
                )
              }
            >
              <MessageSquare />
              Message
            </button>
          </div>
        )}
        {!j && !c.blocked && (
          <button className="btn" onClick={() => go("request/" + c.id)}>
            <Star />
            Request a review
          </button>
        )}
      </article>
      {j ? (
        <>
          {d && !c.blocked && (
            <article>
              <h2>
                <Clock3 />
                {j.first ? "Final" : "First"} follow-up ·{" "}
                {d < t ? "Overdue" : d === t ? "Due today" : date(d)}
              </h2>
              {!c.blocked && (
                <button
                  className="btn primary"
                  onClick={() =>
                    go("message/" + j.id + "/" + (j.first ? 4 : 3))
                  }
                >
                  Prepare follow-up
                </button>
              )}
              <div className="actions">
                <button
                  className="btn"
                  onClick={() =>
                    update(
                      {
                        ...(j.first ? { final: t } : { first: t }),
                        snooze: undefined,
                      },
                      "Contact recorded",
                    )
                  }
                >
                  Mark contacted
                </button>
                <button
                  className="btn"
                  onClick={() =>
                    update({ snooze: day(d < t ? t : d, 1) }, "Snoozed")
                  }
                >
                  Snooze a day
                </button>
              </div>
              <button
                className="link"
                onClick={() => update({ stopped: true }, "Reminder closed")}
              >
                Close reminder
              </button>
            </article>
          )}
          <article>
            {!booked(j) && (
              <button
                className="btn primary"
                onClick={() => go("quote/" + j.id)}
              >
                {j.quoted ? "Revise quote" : "Record quote"}
              </button>
            )}
            {open(j) && (
              <>
                <button className="btn" onClick={() => go("accept/" + j.id)}>
                  Accept & schedule
                </button>
                <div className="actions">
                  <button
                    className="btn"
                    onClick={() =>
                      update({ stopped: true }, "Customer responded")
                    }
                  >
                    Customer responded
                  </button>
                  <button
                    className="btn"
                    onClick={() =>
                      update({ status: "No response" }, "No response")
                    }
                  >
                    No response
                  </button>
                  <button className="btn" onClick={() => go("decline/" + j.id)}>
                    Decline
                  </button>
                </div>
              </>
            )}
            {booked(j) && !j.done && (
              <button
                className="btn primary"
                onClick={() => go("complete/" + j.id)}
              >
                Complete job
              </button>
            )}
            {j.done && !j.reviewed && !c.blocked && (
              <button
                className="btn primary"
                onClick={() =>
                  go("message/" + j.id + "/" + (j.request ? 8 : 7))
                }
              >
                <Star />
                {j.request ? "Review reminder" : "Request review"}
              </button>
            )}
            <Row icon={<CalendarPlus />} to={"visit//" + j.id}>
              Arrange appointment
            </Row>
            <details>
              <summary>Job photos ({j.photos?.length || 0})</summary>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file?.type.startsWith("image/"))
                    update(
                      {
                        photos: [
                          ...(j.photos || []),
                          URL.createObjectURL(file),
                        ],
                      },
                      "Photo added",
                    );
                }}
              />
              {j.photos?.map((src) => (
                <a
                  href={src}
                  key={src}
                  target="_blank"
                  style={{ backgroundImage: "url(" + src + ")" }}
                  className="photo"
                  aria-label="View photo"
                />
              ))}
            </details>
          </article>
          <article>
            <Head>History</Head>
            {j.history
              .slice()
              .reverse()
              .map((h, i) => (
                <p key={i}>{h}</p>
              ))}
          </article>
        </>
      ) : (
        <>
          <article>
            <Head>Job history</Head>
            {list.map((a) => (
              <JobRow key={a.id} j={a} />
            ))}
            {!list.length && <Empty />}
          </article>
          <button
            className="btn"
            onClick={() => {
              saveCustomer({ ...c, archived: !c.archived });
              go("customers");
            }}
          >
            {c.archived ? "Restore" : "Archive"} customer
          </button>
          <button className="btn danger" onClick={() => removeCustomer(c.id)}>
            Delete customer
          </button>
        </>
      )}
    </>
  );
}
export function Records() {
  const { route, jobs, customers } = useApp(),
    [p, id, cid] = route.split("/"),
    j = jobs.find((a) => a.id === id),
    c = customers.find((a) => a.id === (j?.cid || cid || id));
  if (p === "number" && c)
    return (
      <>
        <Title>Add phone number</Title>
        <Form
          button="Save number"
          save={(v) => {
            const number = phone(v.phone, "353");
            if (!number) {
              toast("Enter an Irish number or include +44 for the UK.");
              return false;
            }
            saveCustomer({ ...c, phone: number });
            if (history.state?.inside) history.back();
            else go("person/" + c.id);
          }}
        >
          <h2>{c.name}</h2>
          <Field
            label="Phone"
            name="phone"
            type="tel"
            required
            placeholder="+353"
          />
        </Form>
      </>
    );
  if (["customers", "jobs", "enquiries"].includes(p))
    return (
      <Directory
        people={p === "customers"}
        initial={p === "enquiries" ? "New enquiry" : "All"}
      />
    );
  if (["customer", "enquiry", "import"].includes(p))
    return <ContactForm c={c} enquiry={p === "enquiry"} />;
  if (["editjob", "quote", "accept", "complete", "decline"].includes(p))
    return <WorkForm c={c} j={j} kind={p} />;
  if (p === "follow") return <Follow />;
  if (c) return <Details c={c} j={j} />;
  return (
    <button className="btn" onClick={() => go("home")}>
      Return home
    </button>
  );
}
