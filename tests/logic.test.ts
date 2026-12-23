import test from "node:test";
import assert from "node:assert/strict";
import { seed, phone, link, due, metrics, cents, day } from "../app/data";
const t = "2026-12-22",
  { settings, jobs, customers } = seed(t);
test("sample and report totals", () => {
  assert.equal(customers.length, 25);
  assert.equal(jobs.length, 40);
  const m = metrics(jobs, day(t, -89), t);
  assert.equal(m.Enquiries, 40);
  assert.equal(m.Outstanding, "€5,750");
  assert.equal(cents("19.99"), 1999);
  assert.equal(m["Pending quotes"], 4);
  assert.equal(
    jobs.filter((j) => due(j, settings) && due(j, settings) <= t).length,
    3,
  );
});
test("reminder stops on reply and booking", () => {
  const j = jobs[1];
  assert.equal(due(j, settings), day(t, -1));
  assert.equal(due({ ...j, first: t }, settings), day(t, 4));
  assert.equal(due({ ...j, stopped: true }, settings), "");
  assert.equal(due({ ...j, status: "Job confirmed" }, settings), "");
});
test("phone validation and message encoding", () => {
  assert.equal(phone("020 7946 0123", "44"), "+442079460123");
  assert.equal(phone("Demo • 007", "353"), "");
  assert.equal(link("Demo • 007", "hello", true, true), "");
  const body = "Hello Éanna, it's €600.\n\nhttps://example.com/review?a=b&c=d";
  for (const [wa, ios, expected] of [
    [true, false, "https://wa.me/442079460123?text="],
    [false, true, "sms:+442079460123&body="],
    [false, false, "sms:+442079460123?body="],
  ] as const) {
    assert.equal(
      link("+442079460123", body, wa, ios),
      expected + encodeURIComponent(body),
    );
  }
});
test("booking moves the quote into booked totals without recording payment", () => {
  const quote = jobs[1];
  const accepted = {
    ...quote,
    status: "Job confirmed",
    booked: t,
    value: quote.price,
    start: t,
  };
  const m = metrics([accepted], day(t, -7), t);
  assert.equal(m.Booked, "€950");
  assert.equal(m["Jobs booked"], 1);
  assert.equal(m["Pending quotes"], 0);
  assert.equal(m.Paid, "€0");
  assert.equal(due(accepted, settings), "");
});
import { readContact } from "../app/contact";
test("contact clipboard and vCard parsing", () => {
  assert.deepEqual(readContact("Jane Ryan\nMobile: +44 20 7946 0123"), {
    name: "Jane Ryan",
    numbers: ["+442079460123"],
  });
  assert.equal(readContact("+442079460123").name, "");
  assert.equal(
    readContact(
      "BEGIN:VCARD\r\nN:Ryan;Jane;;;\r\nTEL;TYPE=CELL:tel:+442079460123\r\nEND:VCARD",
      true,
    ).name,
    "Jane Ryan",
  );
  assert.throws(() => readContact("BEGIN:VCARD\nBEGIN:VCARD", true));
});
