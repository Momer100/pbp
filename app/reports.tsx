import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import { Download, Printer } from "lucide-react";
import { go, useApp } from "./store";
import { metrics, date, days, day, booked, sum } from "./data";

import { Head, Title, Row } from "./ui";
export function Reports() {
  const { jobs, quickHistory, t, route, settings: s } = useApp(),
    [range, pick] = useState("This month"),
    [start, a] = useState(day(t, -30)),
    [end, b] = useState(t);
  const first = t.slice(0, 8) + "01",
    last = day(first, -1),
    [from, to] =
      range === "This month"
        ? [first, t]
        : range === "Last month"
          ? [last.slice(0, 8) + "01", last]
          : range === "Custom"
            ? [start, end]
            : [day(t, range === "Last 30 days" ? -29 : -89), t];
  if (route === "marketing")
    return (
      <>
        <Title back>Marketing</Title>
        <article>
          <h2>Illustrative data only</h2>
          <p>Sample month · No live connections</p>
          {[
            "Google Maps views · 820",
            "Call button clicks · 24",
            "Website impressions · 6,420",
            "Website clicks · 210",
            "Review growth · +3",
            "Local search visibility · 42%",
            "Completed · Updated service pages",
            "Next · Refresh Dundalk listings",
          ].map((n) => (
            <p key={n}>{n}</p>
          ))}
        </article>
      </>
    );
  const valid = from && to && from <= to,
    m = metrics(jobs, from, to),
    width = valid ? Math.ceil((days(to, from) + 1) / 6) : 1;
  m["Review requests"] += quickHistory.filter(
    (r) => !r.jid && r.date >= from && r.date <= to,
  ).length;
  m["Reviews confirmed"] += quickHistory.filter(
    (r) => r.reviewed && r.reviewed >= from && r.reviewed <= to,
  ).length;
  const chart = valid
    ? Array.from(
        { length: Math.ceil((days(to, from) + 1) / width) },
        (_, i) => {
          const d = day(from, width * i),
            inside = (v?: string) =>
              v && v >= d && v <= to && v < day(d, width),
            won = jobs.filter((j) => booked(j) && inside(j.booked));
          return {
            date: date(d),
            Enquiries: jobs.filter((j) => inside(j.created)).length,
            Bookings: won.length,
            Euros: sum(won, "value") / 100,
          };
        },
      )
    : [];
  function download() {
    const el = document.createElement("a");
    el.download = "report-" + from + ".csv";
    el.href =
      "data:text/csv;charset=utf-8," +
      encodeURIComponent(
        [
          "Demo," + from + "," + to,
          ...Object.entries(m).map(([k, v]) => k + ',"' + v + '"'),
        ].join("\r\n"),
      );
    el.click();
  }
  return (
    <>
      <Title>Reports</Title>
      <select
        aria-label="Range"
        value={range}
        onChange={(e) => pick(e.target.value)}
      >
        {[
          "This month",
          "Last month",
          "Last 30 days",
          "Last 90 days",
          "Custom",
        ].map((i) => (
          <option key={i}>{i}</option>
        ))}
      </select>
      {range === "Custom" && (
        <div className="actions">
          <label>
            From
            <input
              type="date"
              value={start}
              onChange={(e) => a(e.target.value)}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={end}
              onChange={(e) => b(e.target.value)}
            />
          </label>
        </div>
      )}
      {valid ? (
        <>
          <p>
            {s.business} · Demo · {date(from)} – {date(to, "d MMM yyyy")}
          </p>
          <article>
            <div className="stats">
              {(["Quoted", "Booked", "Paid"] as const).map((k) => (
                <div key={k}>
                  {k}
                  <strong>{m[k]}</strong>
                </div>
              ))}
            </div>
          </article>
          <article>
            <Head>Enquiries vs jobs booked</Head>
            <p>
              ■ Enquiries　<span style={{ color: "#a76200" }}>■ Bookings</span>
            </p>
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={chart}>
                <CartesianGrid vertical={false} stroke="#edf0f4" />
                <XAxis dataKey="date" fontSize={12} />
                <YAxis width={24} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="Enquiries" fill={s.navy} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Bookings" fill={s.accent} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </article>
          <article>
            <Head>Booked value (€)</Head>
            <ResponsiveContainer width="100%" height={165}>
              <LineChart data={chart}>
                <XAxis dataKey="date" fontSize={12} />
                <YAxis width={50} fontSize={12} />
                <Tooltip />
                <Line dataKey="Euros" stroke={s.navy} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </article>
          <article>
            <Head>Business summary</Head>
            {Object.entries(m).map(([k, v]) => (
              <div className="pair" key={k}>
                {k}
                <b>{v}</b>
              </div>
            ))}
            <p>
              Conversion counts bookings from enquiries or quotes in this
              period, including pending decisions in the denominator. Declines
              use the enquiry date.
            </p>
          </article>
          {(["source", "service", "town"] as const).map((key, i) => {
            const counts = new Map<string, number>();
            jobs
              .filter((j) => j.created >= from && j.created <= to)
              .forEach((j) =>
                counts.set(
                  j[key] || "Unknown",
                  (counts.get(j[key] || "Unknown") || 0) + 1,
                ),
              );
            return (
              <article key={key}>
                <Head>{["Enquiry sources", "Services", "Areas"][i]}</Head>
                {Array.from(counts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([k, n]) => (
                    <div className="pair" key={k}>
                      {k}
                      <b>{n}</b>
                    </div>
                  ))}
              </article>
            );
          })}
          <div className="actions">
            <button className="btn primary" onClick={download}>
              <Download />
              Export CSV
            </button>
            <button className="btn" onClick={() => window.print()}>
              <Printer />
              Print / PDF
            </button>
          </div>
        </>
      ) : (
        <p>Choose a valid date range.</p>
      )}
      <Row to={() => go("marketing")}>Sample marketing report</Row>
    </>
  );
}
