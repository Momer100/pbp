import { useState } from "react";
import { Copy, MessageSquareText } from "lucide-react";
import { Customer, Job } from "./data";
import { get, go, saveJob, set, toast, useApp } from "./store";
import { Title, copy, Empty } from "./ui";

export function ReviewDraft({
  customer,
  job,
  reminder = false,
}: {
  customer?: Customer;
  job?: Job;
  reminder?: boolean;
}) {
  const { settings: s, route, drafts, t, tour } = useApp();
  const [asked, ask] = useState(false);
  const url =
    tour >= 0 || !s.reviewLink ? location.origin + "/review" : s.reviewLink;
  const first = customer?.name.trim().split(/\s+/)[0];
  const signature = s.owner.trim() || "Larry";
  const template = s.templates[reminder ? 8 : 7];
  const initial = template
    ? template
        .replaceAll("{first}", first || "there")
        .replaceAll("{link}", url)
        .replaceAll("{signature}", signature)
        .replaceAll("{work}", job?.description || "our work")
    : `Hi${first ? " " + first : ""}, ${reminder ? "if you have a moment, I’d love to hear how the work turned out." : "thanks again for choosing " + s.business + "."} If you have a minute, I’d really appreciate an honest Google review.\n\n${url}\n\nThanks,\n${signature}`;
  const [text, edit] = useState(drafts[route]?.text ?? initial);
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function sent() {
    if (job)
      saveJob(
        {
          ...job,
          ...(reminder ? { reminded: true } : { request: t, reminded: false }),
        },
        reminder ? "Review reminder sent" : "Review request sent",
      );
    else
      set((state) => ({
        quickHistory: [
          { name: customer?.name || "", number: "", date: t },
          ...state.quickHistory,
        ],
      }));
    delete get().drafts[route];
    go("reviews", true);
    toast("Recorded as sent");
  }
  return (
    <>
      <Title>{reminder ? "Review reminder" : "Request a review"}</Title>
      {customer?.blocked ? (
        <Empty>Do not contact</Empty>
      ) : job?.reviewed || (!reminder && job?.request) ? (
        <Empty>Already requested</Empty>
      ) : asked ? (
        <article>
          <h2>Did you send the text?</h2>
          <div className="actions">
            <button className="btn primary" onClick={sent}>
              Yes, I sent it
            </button>
            <button className="btn" onClick={() => ask(false)}>
              Not yet
            </button>
          </div>
        </article>
      ) : (
        <article>
          <label>
            Message draft
            <textarea
              rows={10}
              value={text}
              onChange={(e) => {
                edit(e.target.value);
                get().drafts[route] = { text: e.target.value };
              }}
            />
          </label>
          {text.trim() && (
            <a
              className="btn primary"
              href={
                "sms:" + (ios ? "&" : "?") + "body=" + encodeURIComponent(text)
              }
              onClick={() => setTimeout(() => ask(true), 0)}
            >
              <MessageSquareText />
              Send as SMS
            </a>
          )}
          <button
            className="btn"
            disabled={!text.trim()}
            onClick={async () => {
              if (await copy(text)) ask(true);
            }}
          >
            <Copy />
            Copy message
          </button>
        </article>
      )}
    </>
  );
}
