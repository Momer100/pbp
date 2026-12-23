import { ReactNode, useRef, useState } from "react";
import { ChevronRight, LucideIcon, ArrowLeft } from "lucide-react";
import { get, go, set, toast, useApp } from "./store";
import { Customer, Job, date, due, eur } from "./data";
import { useForm } from "react-hook-form";
export function Icon({
  i: I,
  color = "grey",
}: {
  i: LucideIcon;
  color?: string;
}) {
  return (
    <span className={"ico " + color}>
      <I />
    </span>
  );
}
export function Title({
  children,
  action,
  back = true,
}: {
  children: ReactNode;
  action?: ReactNode;
  back?: boolean;
}) {
  return (
    <div className="title">
      {back && (
        <button
          aria-label="Back"
          onClick={() => (history.state?.inside ? history.back() : go("home"))}
        >
          <ArrowLeft />
        </button>
      )}
      <h1>{children}</h1>
      {action}
    </div>
  );
}
export function Head({
  children,
  to,
  label = "View all",
}: {
  children: ReactNode;
  to?: string;
  label?: string;
}) {
  return (
    <div className="head">
      <h2>{children}</h2>
      {to && (
        <button onClick={() => go(to)}>
          {label}
          <ChevronRight size={15} />
        </button>
      )}
    </div>
  );
}
export function Row({
  to,
  icon,
  children,
  sub,
  end,
}: {
  to: string | (() => void);
  icon?: ReactNode;
  children: ReactNode;
  sub?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <button
      className="row"
      onClick={() => (typeof to === "string" ? go(to) : to())}
    >
      {icon}
      <span className="grow">
        {children}
        {sub && <small>{sub}</small>}
      </span>
      {end}
      <ChevronRight className="chev" />
    </button>
  );
}
export function Badge({ children }: { children: string }) {
  return (
    <span
      className={
        "badge " +
        (/confirmed|Completed|Booked|progress/.test(children)
          ? "green"
          : /Quote|Due|Follow/.test(children)
            ? "amber"
            : /Declined|Cancelled|Overdue/.test(children)
              ? "red"
              : "blue")
      }
    >
      {children === "Job confirmed" ? "Booked" : children}
    </span>
  );
}
export function Avatar({ c }: { c: Customer }) {
  return (
    <span
      className={
        "avatar " +
        ["blue", "green", "purple", "grey"][c.name.charCodeAt(0) % 4]
      }
    >
      {c.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)}{" "}
    </span>
  );
}
export function JobRow({
  j,
  reminder = false,
}: {
  j: Job;
  reminder?: boolean;
}) {
  const { customers, t, settings } = useApp(),
    c = customers.find((c) => c.id === j.cid)!,
    d = due(j, settings);
  return (
    <Row
      to={"job/" + j.id}
      icon={<Avatar c={c} />}
      sub={
        <>
          {j.description} · {j.town}
          <br />
          {date(
            reminder
              ? d
              : j.done ||
                  (j.status === "Job confirmed" || j.status === "In progress"
                    ? j.start
                    : "") ||
                  j.quoted ||
                  j.created,
          )}
          {reminder && " · " + (j.first ? "Final" : "First") + " follow-up"}
        </>
      }
      end={
        <span className="right">
          {(j.value ?? j.price) != null && eur((j.value ?? j.price)!)}
          <Badge>
            {d && d <= t ? (d < t ? "Overdue" : "Due today") : j.status}
          </Badge>
        </span>
      }
    >
      {c.name}
    </Row>
  );
}
export function Empty({
  children = "Nothing here yet.",
}: {
  children?: ReactNode;
}) {
  return <p className="empty">{children}</p>;
}
export function Tabs({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <div className="tabs">
      {items.map((i) => (
        <button
          key={i}
          className={value === i ? "selected" : ""}
          onClick={() => onChange(i)}
        >
          {i}
        </button>
      ))}
    </div>
  );
}
export function Field({
  label,
  name,
  value,
  options,
  type = "text",
  required = false,
  min,
  max,
  placeholder,
}: {
  label: string;
  name: string;
  value?: string | number;
  options?: (string | string[])[];
  type?: string;
  required?: boolean;
  min?: number | string;
  max?: number | string;
  placeholder?: string;
}) {
  const { drafts, route } = useApp(),
    props = {
      name,
      required,
      defaultValue: drafts[route]?.[name] ?? value,
      placeholder,
    };
  return (
    <label className={type === "checkbox" ? "check" : ""}>
      {label}
      {options ? (
        <select {...props}>
          {options.map((o) =>
            Array.isArray(o) ? (
              <option key={o[0]} value={o[0]}>
                {o[1]}
              </option>
            ) : (
              <option key={o}>{o}</option>
            ),
          )}
        </select>
      ) : type === "area" ? (
        <textarea {...props} />
      ) : type === "checkbox" ? (
        <input
          type="checkbox"
          name={name}
          required={required}
          defaultChecked={(drafts[route]?.[name] ?? value) === "on"}
        />
      ) : (
        <input
          {...props}
          type={type}
          step={type === "number" ? 0.01 : undefined}
          min={min}
          max={max}
        />
      )}
    </label>
  );
}
export type Values = Record<string, string>;
export function Form({
  children,
  save,
  button = "Save",
}: {
  children: ReactNode;
  save: (v: Values) => void | boolean;
  button?: string;
}) {
  const [error, showError] = useState("");
  const ref = useRef<HTMLFormElement>(null),
    { handleSubmit } = useForm();
  function values() {
    const form = ref.current!,
      v = Object.fromEntries(new FormData(form)) as Values;
    form
      .querySelectorAll<HTMLInputElement>("input[type=checkbox]")
      .forEach((x) => (v[x.name] = x.checked ? "on" : ""));
    return v;
  }
  return (
    <form
      ref={ref}
      autoComplete="off"
      onInvalid={(e) => {
        const el = e.target as HTMLInputElement;
        const details = el.closest("details");
        if (details) details.open = true;
        showError(el.validationMessage);
      }}
      onChange={() => {
        showError("");
        get().drafts[get().route] = values();
      }}
      onSubmit={(event) =>
        handleSubmit(() => {
          const { route, drafts } = get();
          set({ notice: "" });
          if (save(values()) !== false) {
            delete drafts[route];
          } else if (get().notice) {
            const msg = get().notice;
            showError(msg);
            set({ notice: "" });
            const field = /number|phone/i.test(msg)
              ? "phone"
              : /amount|quote/i.test(msg)
                ? "price"
                : /value/i.test(msg)
                  ? "value"
                  : /review/i.test(msg)
                    ? "reviewLink"
                    : "";
            const el = ref.current?.elements.namedItem(field);
            if (el instanceof HTMLElement) {
              const d = el.closest("details");
              if (d) d.open = true;
              el.setAttribute("aria-describedby", "save-error");
              el.focus();
            }
          }
        })(event)
      }
    >
      <article className="fields">
        {children}
        {error && (
          <p id="save-error" role="alert" className="danger">
            {error}
          </p>
        )}
        <button className="btn primary">{button}</button>
      </article>
    </form>
  );
}
export async function copy(s: string) {
  try {
    await navigator.clipboard.writeText(s);
    toast("Copied to clipboard");
    return true;
  } catch {
    return prompt("Select and copy", s) !== null;
  }
}
export function removeCustomer(cid: string) {
  const { customers, jobs, visits } = get();
  if (confirm("Delete this customer, jobs and appointments?")) {
    set({
      customers: customers.filter((c) => c.id !== cid),
      jobs: jobs.filter((j) => j.cid !== cid),
      visits: visits.filter((v) => v.cid !== cid),
      drafts: {},
    });
    go("customers");
  }
}
