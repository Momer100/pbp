import { useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, Copy, Download, Expand, Star } from "lucide-react";
import { date, Customer, Job, link, phone, reviewDue, config } from "./data";
import { go, set, useApp, saveJob, toast, get } from "./store";
import { Row, Head, Title, Empty, copy, Tabs } from "./ui";
import { Picker } from "./records";
export const tones = ["Friendly", "Professional", "Short and simple"];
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
  "Just checking you received my quote for {work}. Happy to answer any questions.",
  "One last check about my quote for {work}. Would you like to go ahead?",
  "Thanks for booking {work}. We’ll get started{start}.",
  "A quick reminder about our appointment{when}.",
  "I hope you’re enjoying the results of {work}! If you have a minute, I’d appreciate your honest feedback.\n\n{link}",
  "If you have a moment, we’d love your honest feedback on {work}.\n\n{link}",
  "Thanks again for choosing us for {work}!",
];
const short = [
  "Thanks for your enquiry about {work}.",
  "Sorry I missed you. When can I call?",
  "Appointment confirmed{when}.",
  "Did you get my quote for {work}?",
  "Still interested in {work}?",
  "Booking confirmed{start}.",
  "Appointment reminder{when}.",
  "How was our work? Leave honest feedback here: {link}",
  "We’d welcome your feedback: {link}",
  "Thanks for choosing us!",
];
function template(k: number, tone: string, s: typeof config) {
  return (
    s.templates[k + tone] ??
    (tone === tones[1] ? "Dear" : "Hi") +
      " {first},\n\n" +
      (tone === tones[2]
        ? short[k]
        : tone === tones[1]
          ? bodies[k]
              .replace("Just checking", "I’m writing to check")
              .replace(
                "Happy to answer any questions.",
                "Please let me know if you have any questions.",
              )
              .replaceAll("!", ".")
          : bodies[k]) +
      "\n\n" +
      (tone === tones[1]
        ? "Kind regards,\n"
        : tone === tones[0]
          ? "Thanks,\n"
          : "") +
      "{signature}"
  );
}
function Templates() {
  const { settings: s } = useApp(),
    [k, choose] = useState(0),
    [tone, pick] = useState(s.tone);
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
        <Tabs items={tones} value={tone} onChange={pick} />
        <textarea
          aria-label="Template text"
          value={template(k, tone, s)}
          onChange={(e) =>
            set({
              settings: {
                ...s,
                templates: { ...s.templates, [k + tone]: e.target.value },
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
            delete templates[k + tone];
            set({ settings: { ...s, templates } });
          }}
        >
          Restore default
        </button>
      </article>
    </>
  );
}
function Testing() {
  const { enabled, recipient } = useApp(),
    [code, country] = useState("353"),
    [input, enter] = useState(recipient),
    [allowed, allow] = useState(false),
    [name, pick] = useState("");
  const n = phone(input, code);
  return (
    <>
      <Title back>Phone testing</Title>
      <article>
        <h2>{enabled ? "Testing enabled" : "Preview only"}</h2>
        <p>{recipient || "No test number set"}</p>
        {recipient && (
          <div className="actions">
            <button className="btn" onClick={() => set({ enabled: !enabled })}>
              {enabled ? "Disable" : "Enable"} testing
            </button>
            <button
              className="btn"
              onClick={() => {
                set({ recipient: "", enabled: false });
                enter("");
                pick("");
                allow(false);
              }}
            >
              Clear number
            </button>
          </div>
        )}
      </article>
      <Picker
        onPick={(name, num) => {
          pick(name);
          enter(num);
          allow(false);
        }}
      />
      <article>
        <h2>{name || "Test destination"}</h2>
        <select
          aria-label="Country"
          value={code}
          onChange={(e) => {
            country(e.target.value);
            allow(false);
          }}
        >
          <option value="353">Ireland +353</option>
          <option value="44">United Kingdom +44</option>
        </select>
        <label>
          Test number
          <input
            type="tel"
            value={input}
            onChange={(e) => {
              enter(e.target.value);
              allow(false);
            }}
          />
        </label>
        <p>{n || "Enter a valid Irish or UK number."}</p>
        <label className="check">
          I have permission to use this number for testing
          <input
            type="checkbox"
            checked={allowed}
            onChange={(e) => allow(e.target.checked)}
          />
        </label>
        <button
          className="btn primary"
          disabled={!n || !allowed}
          onClick={() => {
            set({ recipient: n, enabled: true });
            toast("Testing enabled for " + n);
          }}
        >
          Confirm & enable testing
        </button>
      </article>
    </>
  );
}
function Draft({ c, j, k }: { c: Customer; j?: Job; k: number }) {
  const {
      settings: s,
      route,
      drafts,
      visits,
      enabled,
      recipient,
      t,
    } = useApp(),
    draft = drafts[route];
  const [tone, pick] = useState(draft?.tone || s.tone),
    [kind, choose] = useState(draft ? +draft.kind : k),
    [text, edit] = useState<string | undefined>(draft?.text),
    [confirming, ask] = useState("");
  const v = visits.find((v) => !v.done && v.cid === c.id);
  const work =
    j?.service === "Bedroom painting" && j.rooms
      ? "painting your " + j.rooms + " bedroom" + (j.rooms === 1 ? "" : "s")
      : j?.service === "Kitchen cabinet respraying"
        ? "respraying your kitchen cabinets"
        : j?.description.toLowerCase() || "your painting project";
  const msg =
    text ??
    template(kind, tone, s)
      .replaceAll("{first}", c.name.split(" ")[0])
      .replaceAll("{work}", work)
      .replaceAll(
        "{signature}",
        [s.owner, s.business].filter(Boolean).join(" · "),
      )
      .replaceAll("{link}", location.origin + "/review")
      .replaceAll("{when}", v ? " on " + date(v.date) + " at " + v.time : "")
      .replaceAll(
        "{start}",
        j?.start ? " on " + date(j.start) : " as arranged",
      );
  function change(n: number, tone: string, body?: string) {
    choose(n);
    pick(tone);
    edit(body);
    get().drafts[route] = {
      kind: String(n),
      tone,
      ...(body === undefined ? {} : { text: body }),
    };
    ask("");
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
  if (c.blocked) return <Empty>Do not contact</Empty>;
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
          onChange={(e) => change(+e.target.value, tone)}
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
        <Tabs items={tones} value={tone} onChange={(v) => change(kind, v)} />
        <label>
          Message draft
          <textarea
            value={msg}
            onChange={(e) => change(kind, tone, e.target.value)}
          />
        </label>
        <button className="btn" onClick={() => copy(msg)}>
          <Copy />
          Copy message
        </button>
        {enabled && recipient ? (
          <>
            <p>Test destination · {recipient}</p>
            <div className="actions">
              {["WhatsApp", "SMS"].map((n) => (
                <button className="btn" key={n} onClick={() => ask(n)}>
                  Open {n}
                </button>
              ))}
            </div>
            {confirming && (
              <a
                className="btn primary"
                href={link(
                  recipient,
                  msg,
                  confirming === "WhatsApp",
                  /iPhone|iPad|iPod/.test(navigator.userAgent),
                )}
                target={confirming === "WhatsApp" ? "_blank" : undefined}
                rel="noreferrer"
              >
                Continue to {confirming} · {recipient}
              </a>
            )}
            <button className="link" onClick={() => copy(recipient)}>
              Copy number
            </button>
            {!!navigator.share && (
              <button
                className="link"
                onClick={() => {
                  if (
                    confirm(
                      "Share this draft only with your authorised test recipient " +
                        recipient +
                        "?",
                    )
                  )
                    navigator
                      .share({ text: msg })
                      .catch(() => toast("Sharing cancelled"));
                }}
              >
                Share draft
              </button>
            )}
          </>
        ) : (
          <button className="btn" onClick={() => go("phone")}>
            Enable phone testing
          </button>
        )}
        <p>
          Nothing is sent automatically. If your app opens blank, paste the
          copied message.
        </p>
        <button className="btn primary" disabled={!msg.trim()} onClick={mark}>
          Mark as sent
        </button>
        <button
          className="link"
          onClick={() => {
            ask("");
            toast("Draft kept. No message recorded.");
          }}
        >
          Not sent
        </button>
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
  const { settings: s } = useApp(),
    ref = useRef<SVGSVGElement>(null),
    [full, toggle] = useState(false),
    url = location.origin + "/review";
  return (
    <>
      <Title back>Review QR</Title>
      <article className={"qr " + (full ? "full" : "")}>
        <h2>Thank you for choosing {s.business}</h2>
        <p>We’d love your honest feedback</p>
        <QRCodeSVG ref={ref} value={url} size={340} marginSize={4} />
        <p>Scan to preview · Demo only</p>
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
  const { route, customers, jobs, settings, t } = useApp(),
    [p, id, k, cid] = route.split("/"),
    j = jobs.find((j) => j.id === id),
    c = customers.find((a) => a.id === (j?.cid || cid));
  if (p === "phone") return <Testing />;
  if (p === "templates") return <Templates />;
  if (p === "qr") return <QR />;
  if (p === "message" && c) return <Draft c={c} j={j} k={+k || 0} />;
  return (
    <>
      <Title>Reviews</Title>
      <button className="btn primary" onClick={() => go("qr")}>
        <QrCode />
        Show QR code
      </button>
      {["Request a review", "Pending", "Completed reviews"].map((name, i) => {
        const group = jobs.filter(
          (j) => j.done && (j.reviewed ? 2 : j.request ? 1 : 0) === i,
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
                    onClick={() =>
                      saveJob({ ...j, reviewed: t }, "Review confirmed")
                    }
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
