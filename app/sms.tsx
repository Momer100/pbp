import { MessageSquareText } from "lucide-react";
import { link } from "./data";

export function Sms({
  body,
  number = "",
  onOpen,
}: {
  body: string;
  number?: string;
  onOpen: () => void;
}) {
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const href = number
    ? link(number, body, false, ios)
    : "sms:" + (ios ? "&" : "?") + "body=" + encodeURIComponent(body);
  const label = (
    <>
      <MessageSquareText />
      Send as SMS
    </>
  );
  return body.trim() && href ? (
    <a
      className="btn primary"
      href={href}
      onClick={() => setTimeout(onOpen, 0)}
    >
      {label}
    </a>
  ) : (
    <button className="btn primary" disabled>
      {label}
    </button>
  );
}
