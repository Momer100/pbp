"use client";

import { ContactRound, Copy, MessageSquareText } from "lucide-react";
import type { MouseEvent } from "react";
import { phone, link, type Customer } from "./data";
import { get, go, set, toast, saveJob, useApp } from "./store";
import { Title, copy } from "./ui";

type Contact = { name?: string[]; tel?: string[] };
type Entry = { name: string; number: string; date: string; jid?: string };
type Drafts = ReturnType<typeof get>["drafts"];

function picker() {
  return window.isSecureContext
    ? (
        navigator as Navigator & {
          contacts?: {
            select: (
              fields: string[],
              options: { multiple: false },
            ) => Promise<Contact[]>;
          };
        }
      ).contacts
    : undefined;
}

function update(fields: Record<string, string>, replace = false) {
  set(({ drafts }) => ({
    drafts: {
      ...drafts,
      quick: { ...(replace ? {} : drafts.quick), handed: "", ...fields },
    },
  }));
}

function clearQuickDraft(drafts: Drafts) {
  const next = { ...drafts };
  delete next.quick;
  return next;
}

function draft() {
  const { drafts, settings: s, tour, customers } = get();
  const {
    name = "",
    number = "",
    text,
    handed = "",
    choices = "",
    warning = "",
  } = drafts.quick || {};
  const first = name.trim().split(/\s+/)[0];
  const url =
    tour >= 0 || !s.reviewLink ? location.origin + "/review" : s.reviewLink;
  const body =
    text ??
    `Hi${first ? " " + first : ""}, thanks again for choosing ${s.business}. If you have a minute, I’d really appreciate an honest Google review.\n\n${url}\n\nThanks,\n${s.owner.trim() || "Larry"}`;
  const destination = phone(number.trim(), "353");
  const matches = destination
    ? customers.filter((c) => phone(c.phone, "353") === destination)
    : [];
  const blocked = matches.some((c) => c.blocked);
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const error = blocked
    ? "This number is marked do not contact."
    : number.trim() && !destination
      ? "Check the number. Use +44 for a UK number."
      : "";
  const href =
    error || !body.trim() || choices
      ? ""
      : destination
        ? link(destination, body, false, ios)
        : "sms:" + (ios ? "&" : "?") + "body=" + encodeURIComponent(body);
  return {
    name,
    number,
    body,
    handed,
    choices,
    warning,
    destination,
    matches,
    error,
    href,
    blocked,
  };
}

function openNumber(number: string, open: boolean) {
  update({ number, choices: "", warning: "" });
  const { href } = draft();
  if (open && number && href) {
    update({ handed: "sms" });
    window.scrollTo(0, 0);
    window.location.href = href;
  }
}

async function choose(open: boolean) {
  if (
    get().drafts.quick?.text !== undefined &&
    !confirm("Replace your edited text with a new personalised message?")
  )
    return;
  const api = picker();
  if (!api?.select) return;
  try {
    const [c] = await api.select(["name", "tel"], { multiple: false });
    if (!c || get().route !== "quick") return;
    const numbers = [...new Set(c.tel?.map((n) => n.trim()).filter(Boolean))];
    update(
      {
        name: c.name?.[0] || "",
        number: "",
        choices: numbers.length > 1 ? JSON.stringify(numbers) : "",
        open: open ? "yes" : "",
        warning: numbers.length ? "" : "No phone number saved. Enter it below.",
      },
      true,
    );
    if (numbers.length === 1) openNumber(numbers[0], open);
  } catch {
    if (get().route === "quick")
      update({
        warning:
          "No contact selected. You can choose a recipient in Messages instead.",
      });
  }
}

export function startQuickReview(source?: Customer | MouseEvent) {
  if (source && "phone" in source) {
    if (source.blocked) {
      toast("Do not contact");
      return;
    }
    if (get().drafts.quick && !confirm("Replace the current review draft?"))
      return;
    update({ name: source.name }, true);
    go("quick");
    openNumber(source.phone.startsWith("Demo") ? "" : source.phone, true);
    return;
  }
  go("quick");
  if (!Object.keys(get().drafts.quick || {}).length) void choose(true);
}

function finish() {
  const { name, handed, destination, matches, blocked } = draft();
  if (!handed || blocked) return;
  const { jobs, t, drafts } = get();
  const eligible =
    matches.length === 1
      ? jobs.filter(
          (j) => j.cid === matches[0].id && j.done && !j.request && !j.reviewed,
        )
      : [];
  const job = eligible.length === 1 ? eligible[0] : undefined;
  if (job) saveJob({ ...job, request: t }, "Review request marked sent");
  const record: Entry = {
    name: name.trim(),
    number: destination,
    date: t,
    jid: job?.id,
  };
  set({
    drafts: {
      ...clearQuickDraft(drafts),
    },
    quickHistory: [record, ...get().quickHistory],
  });
  go("reviews", true);
  toast("Review request recorded");
}

export function QuickReview() {
  useApp();
  const { name, number, body, handed, choices, warning, error, blocked, href } =
    draft();
  const hasPicker = !!picker()?.select;
  return (
    <>
      <Title>Quick review</Title>
      {handed && !blocked && (
        <article>
          <h2>Did you send the text?</h2>
          <p>
            {[name, number].filter(Boolean).join(" · ") ||
              "Recipient chosen in Messages"}
          </p>
          <p>
            If Messages didn’t open, choose Not yet to return to your draft.
          </p>
          <div className="actions">
            <button className="btn primary" onClick={finish}>
              Yes, I sent it
            </button>
            <button className="btn" onClick={() => update({})}>
              Not yet
            </button>
          </div>
        </article>
      )}
      <article hidden={!!handed && !blocked}>
        {warning && <p role="status">{warning}</p>}
        {choices ? (
          <>
            <h2>Choose a number for {name || "this contact"}</h2>
            {(JSON.parse(choices) as string[]).map((n) => (
              <button
                className="btn"
                key={n}
                onClick={() => openNumber(n, get().drafts.quick.open === "yes")}
              >
                {n}
              </button>
            ))}
            <button className="link" onClick={() => update({ choices: "" })}>
              Enter another number
            </button>
          </>
        ) : (
          <>
            {hasPicker && (
              <button className="btn" onClick={() => choose(false)}>
                <ContactRound />
                Choose a contact
              </button>
            )}
            {!number && (
              <p>
                Leave the number blank to choose someone in your messaging app.
              </p>
            )}
            <label>
              First name (optional)
              <input
                value={name}
                autoComplete="off"
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              Phone (optional)
              <input
                type="tel"
                value={number}
                autoComplete="off"
                aria-invalid={!!error}
                aria-describedby={error ? "quick-error" : undefined}
                onChange={(e) => update({ number: e.target.value })}
              />
            </label>
            {error && (
              <p id="quick-error" className="danger" role="alert">
                {error}
              </p>
            )}
            {href && (
              <a
                className="btn primary"
                href={href}
                onClick={() => {
                  update({ handed: "sms" });
                  window.scrollTo(0, 0);
                }}
              >
                <MessageSquareText />
                Send as SMS
              </a>
            )}
            <label>
              Message draft
              <textarea
                value={body}
                onChange={(e) => update({ text: e.target.value })}
              />
            </label>
            <button
              className="btn"
              disabled={blocked || !body.trim()}
              onClick={async () => {
                if (await copy(body)) {
                  update({ handed: "copy" });
                  window.scrollTo(0, 0);
                }
              }}
            >
              <Copy />
              Copy message
            </button>
            <button
              className="btn"
              disabled={blocked || !body.trim()}
              onClick={() => {
                update({ saved: "yes" });
                go("home");
                toast("Tap Resume review to continue");
              }}
            >
              Save for later
            </button>
            <p>Drafts stay in this tab until you refresh or close it.</p>
          </>
        )}
        <button
          className="link"
          onClick={() =>
            set(({ drafts }) => ({ drafts: clearQuickDraft(drafts) }))
          }
        >
          Start over
        </button>
      </article>
    </>
  );
}
