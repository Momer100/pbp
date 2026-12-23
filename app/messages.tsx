import { Sms } from "./sms";
import { useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, Copy, Download, Expand, Star } from "lucide-react";
import { date, Customer, Job, link, phone, reviewDue, config } from "./data";
import { go, set, useApp, saveJob, toast, get } from "./store";
import { ReviewDraft } from "./review-draft";
import { Row, Head, Title, Empty, copy } from "./ui";
const names = [
  "Enquiry reply",
  "Missed call",
  "Appointment confirmation",
  "First follow-up",
  "Final follow-up",
  "Job confirmation",
  "Appointment reminder",
  "Review request",
  "Review reminder",
  "Thank you",
];
const bodies = [
  "Thanks for getting in touch about {work}. I’ll call you to discuss the details.",
  "Sorry I missed your call. When would suit you for a quick chat?",
  "Just confirming our appointment{when}. See you then!",
  "Did my quote for {work} come through? If you have any questions about the work or dates, just let me know.",
  "Just following up once more on the quote for {work}. Would you like to arrange a date, or leave it for now? Either is fine.",
  "Thanks for booking {work}. We’ll get started{start}.",
  "A quick reminder about our appointment{when}.",
  "Thanks for choosing us. If you have a minute, would you mind leaving an honest Google review?\n\n{link}",
  "If you have a moment, we’d love your honest feedback on {work}.\n\n{link}",
  "Thanks again for choosing us for {work}!",
];
function template(k: number, s: typeof config) {
  return (
    s.templates[k] ?? "Hi {first},\n\n" + bodies[k] + "\n\nThanks,\n{signature}"
  );
}
function reviewURL(s: typeof config, tour: number) {
  return tour >= 0 || !s.reviewLink
    ? location.origin + "/review"
    : s.reviewLink;
}
function Templates() {
  const { settings: s } = useApp(),
    [k, choose] = useState(0);
  return (
    <>
      <Title back>Message templates</Title>
      <article>
        <select
          aria-label="Template"
          value={k}
          onChange={(e) => choose(+e.target.value)}
        >
          {names.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        <textarea
          aria-label="Template text"
          value={template(k, s)}
          onChange={(e) =>
            set({
              settings: {
                ...s,
                templates: { ...s.templates, [k]: e.target.value },
              },
            })
          }
        />
        <p>
          Changes apply immediately. Keep the words in braces to personalise
          your drafts.
        </p>
        <button
          className="btn"
          onClick={() => {
            const templates = { ...s.templates };
            delete templates[k];
            set({ settings: { ...s, templates } });
          }}
        >
          Restore default
        </button>
      </article>
    </>
  );
}
function Draft({ c, j, k }: { c: Customer; j?: Job; k: number }) {
  const { settings: s, route, drafts, visits, tour, t } = useApp(),
    draft = drafts[route];
  const [handed, hand] = useState(false);
  const number = phone(c.phone, "353"),
    [kind, choose] = useState(draft ? +draft.kind : k),
    [text, edit] = useState<string | undefined>(draft?.text);
  const visitId = route.split("/")[4];
  const v = visits.find(
    (v) => !v.done && v.cid === c.id && (!visitId || v.id === visitId),
  );
  const work =
    j?.service === "Bedroom painting" && j.rooms
      ? "painting your " + j.rooms + " bedroom" + (j.rooms === 1 ? "" : "s")
      : j?.service === "Kitchen cabinet respraying"
        ? "respraying your kitchen cabinets"
        : j?.description.toLowerCase() || "your painting project";
  const msg =
    text ??
    template(kind, s)
      .replaceAll("{first}", c.name.split(" ")[0])
      .replaceAll("{work}", work)
      .replaceAll(
        "{signature}",
        [s.owner, s.business].filter(Boolean).join(" · "),
      )
      .replaceAll("{link}", reviewURL(s, tour))
      .replaceAll("{when}", v ? " on " + date(v.date) + " at " + v.time : "")
      .replaceAll(
        "{start}",
        j?.start ? " on " + date(j.start) : " as arranged",
      );
  function change(n: number, body?: string) {
    hand(false);
    choose(n);
    edit(body);
    get().drafts[route] = {
      kind: String(n),
      ...(body === undefined ? {} : { text: body }),
    };
  }
  function mark() {
    if (j) {
      const patch =
        kind === 7
          ? { request: t, reminded: false }
          : kind === 8
            ? { reminded: true }
            : kind === 3
              ? { first: t, snooze: undefined }
              : kind === 4
                ? { final: t, snooze: undefined }
                : {};
      saveJob({ ...j, ...patch }, names[kind] + " marked sent");
    } else
      get()
        .customers.filter((a) => a.id === c.id)
        .forEach((a) =>
          set({
            customers: get().customers.map((b) =>
              b.id === a.id
                ? {
                    ...a,
                    notes: [a.notes, t + " · " + names[kind] + " marked sent"]
                      .filter(Boolean)
                      .join("\n"),
                  }
                : b,
            ),
          }),
        );
    delete get().drafts[route];
    go(
      kind === 7 || kind === 8
        ? "reviews"
        : j
          ? "job/" + j.id
          : "person/" + c.id,
    );
    toast("Recorded as sent");
  }
  if (kind === 7 || kind === 8)
    return <ReviewDraft customer={c} job={j} reminder={kind === 8} />;
  if (c.blocked)
    return (
      <>
        <Title>Message</Title>
        <Empty>Do not contact</Empty>
      </>
    );
  if (
    !Number.isInteger(kind) ||
    !names[kind] ||
    (kind === 7 && (!j?.done || j.request)) ||
    (kind === 8 && (!j?.request || j.reviewed)) ||
    ([3, 4].includes(kind) &&
      (!j ||
        j.status !== "Quote sent" ||
        j.stopped ||
        j.final ||
        (kind === 3 && j.first)))
  )
    return (
      <button className="btn" onClick={() => go("person/" + c.id)}>
        Return to customer
      </button>
    );
  return (
    <>
      <Title back>{names[kind]}</Title>
      <article>
        <h2>{c.name}</h2>
        <p>
          {j?.description} · {c.town}
        </p>
        <select
          aria-label="Message type"
          value={kind}
          onChange={(e) => change(+e.target.value)}
        >
          {names.map((n, i) =>
            ([3, 4].includes(i) &&
              (!j ||
                j.status !== "Quote sent" ||
                j.stopped ||
                j.final ||
                (i === 3 && j.first))) ||
            (i === 7 && (!j?.done || j.request)) ||
            (i === 8 && (!j?.request || j.reviewed)) ? null : (
              <option key={n} value={i}>
                {n}
              </option>
            ),
          )}
        </select>
        <label>
          Message draft
          <textarea
            value={msg}
            onChange={(e) => change(kind, e.target.value)}
          />
        </label>
        {number && (
          <p>
            {c.name} · {number}
          </p>
        )}
        <Sms body={msg} number={number} onOpen={() => hand(true)} />
        {number && msg.trim() && (
          <a
            className="btn"
            target="_blank"
            rel="noreferrer"
            onClick={() => hand(true)}
            href={link(number, msg, true, false)}
          >
            Open WhatsApp
          </a>
        )}
        <button
          className="btn"
          onClick={async () => {
            if (await copy(msg)) hand(true);
          }}
        >
          <Copy />
          Copy message
        </button>
        <p>
          Check the draft, then press Send in your messaging app. If the text is
          missing, paste the copied message.
        </p>
        {handed && (
          <section aria-label="Confirm sending">
            <h2>Did you send the message?</h2>
            <div className="actions">
              <button className="btn" onClick={mark}>
                Yes, I sent it
              </button>
              <button className="btn" onClick={() => hand(false)}>
                Not yet
              </button>
            </div>
          </section>
        )}
        <button
          className="link"
          onClick={() => {
            delete get().drafts[route];
            history.back();
          }}
        >
          Cancel
        </button>
      </article>
    </>
  );
}
function QR() {
  const { settings: s, tour } = useApp(),
    ref = useRef<SVGSVGElement>(null),
    [full, toggle] = useState(false),
    url = reviewURL(s, tour);
  return (
    <>
      <Title back>Review QR</Title>
      <article className={"qr " + (full ? "full" : "")}>
        <h2>Thank you for choosing {s.business}</h2>
        <p>We’d love your honest feedback</p>
        <QRCodeSVG ref={ref} value={url} size={340} marginSize={4} />
        <p>
          {tour >= 0 || !s.reviewLink
            ? "Scan to preview · Demo only"
            : "Scan to leave a Google review"}
        </p>
        <button className="btn" onClick={() => toggle(!full)}>
          <Expand />
          {full ? "Close" : "Full screen"}
        </button>
        <button
          className="btn primary"
          onClick={() => {
            const a = document.createElement("a");
            a.download = "probrush-review.svg";
            a.href =
              "data:image/svg+xml;charset=utf-8," +
              encodeURIComponent(
                new XMLSerializer().serializeToString(ref.current!),
              );
            a.click();
          }}
        >
          <Download />
          Download QR
        </button>
        <button className="btn" onClick={() => copy(url)}>
          Copy link
        </button>
      </article>
    </>
  );
}
export function Messages() {
  const { route, customers, jobs, settings, t, quickHistory } = useApp(),
    [p, id, k, cid] = route.split("/"),
    j = jobs.find((j) => j.id === id),
    c = customers.find((a) => a.id === (j?.cid || cid));
  if (p === "request" || p === "quick") {
    const person = customers.find((x) => x.id === id);
    const completed = jobs.find(
      (x) => x.cid === id && x.done && !x.request && !x.reviewed,
    );
    return <ReviewDraft customer={person} job={completed} />;
  }
  if (p === "templates") return <Templates />;
  if (p === "qr") return <QR />;
  if (p === "message" && c) return <Draft c={c} j={j} k={+k || 0} />;
  return (
    <>
      <Title>Reviews</Title>
      <div className="actions">
        <button className="btn primary" onClick={() => go("request")}>
          Request a review
        </button>
        <button className="btn" onClick={() => go("qr")}>
          <QrCode />
          Show QR code
        </button>
      </div>
      <a
        className="btn"
        target="_blank"
        rel="noreferrer"
        href="https://www.google.com/maps/search/?api=1&query=ProBrush%20Painters%20Dundalk%20Ireland"
      >
        Check reviews on Google Maps ↗
      </a>
      {quickHistory.length > 0 && (
        <article>
          <Head>Other requests sent</Head>
          {quickHistory.map((v, i) => (
            <div key={i}>
              <p>
                {v.name || "SMS request"} · Sent {date(v.date)}
                {v.reviewed ? " · Review received " + date(v.reviewed) : ""}
              </p>
              {!v.reviewed && (
                <button
                  className="link"
                  onClick={() => {
                    if (confirm("Have you seen this review on Google?"))
                      set({
                        quickHistory: quickHistory.map((r, index) =>
                          i === index ? { ...r, reviewed: t } : r,
                        ),
                      });
                  }}
                >
                  Confirm review received
                </button>
              )}
            </div>
          ))}
        </article>
      )}
      {["Completed jobs", "Pending", "Completed reviews"].map((name, i) => {
        const group = jobs.filter(
          (j) =>
            j.done &&
            (i === 2 || !customers.find((c) => c.id === j.cid)?.blocked) &&
            (j.reviewed ? 2 : j.request ? 1 : 0) === i,
        );
        return (
          <article key={name}>
            <Head>{name}</Head>
            {group.map((j) => (
              <div key={j.id}>
                <Row
                  icon={<Star />}
                  to={
                    i === 2
                      ? "job/" + j.id
                      : "message/" + j.id + "/" + (i ? 8 : 7)
                  }
                  sub={
                    j.description +
                    (j.request ? " · Sent " + date(j.request) : "") +
                    (i === 1
                      ? j.reminded
                        ? " · Reminded"
                        : reviewDue(j, settings) <= t
                          ? " · Reminder due"
                          : " · Remind " + date(reviewDue(j, settings))
                      : "")
                  }
                >
                  {customers.find((c) => c.id === j.cid)?.name}
                </Row>
                {i === 1 && (
                  <button
                    className="link"
                    onClick={() => {
                      if (confirm("Have you seen this review on Google?"))
                        saveJob({ ...j, reviewed: t }, "Review confirmed");
                    }}
                  >
                    Confirm review received
                  </button>
                )}
              </div>
            ))}
            {!group.length && <Empty />}
          </article>
        );
      })}
    </>
  );
}
