import { test, expect, Page } from "@playwright/test";
import { today } from "../app/data";
const btn = (p: Page, name: string) =>
  p
    .getByRole("button", { name, exact: true })
    .filter({ visible: true })
    .first();
test.beforeEach(async ({ page: p }) => {
  await p.goto("/");
  await expect(p.getByText("€5,750")).toBeVisible();
});
test("customer creation, draft, editing and filtering", async ({ page: p }) => {
  await btn(p, "Add").click();
  await btn(p, "Add customer").click();
  await p.getByLabel("Name", { exact: true }).fill("Demo");
  await btn(p, "Home").click();
  await p.goBack();
  await expect(p.getByLabel("Name", { exact: true })).toHaveValue("Demo");
  await p.getByLabel("Name", { exact: true }).fill("Demo Tester");
  await btn(p, "Save customer").click();
  await btn(p, "Edit details or notes").click();
  await p.getByLabel("Town").fill("Navan");
  await btn(p, "Save customer").click();
  await btn(p, "Customers").click();
  await p.getByLabel("Search").fill("Tester");
  await expect(p.locator(".row")).toContainText("Navan");
  await p.getByLabel("Filter status").selectOption("Completed");
  await expect(p.getByText("No matches")).toBeVisible();
});
test("simulate, quote, revise, follow up, book, complete, review and reset", async ({
  page: p,
}) => {
  const click = (n: string) => btn(p, n).click();
  await click("Demo");
  await click("Simulate website enquiry");
  await click("Record quote");
  await p.getByLabel("Quote amount").fill("750.50");
  await click("Mark quote as sent");
  await expect(p.getByText("€750.50", { exact: true })).toBeVisible();
  await click("Revise quote");
  await p.getByLabel("Quote amount").fill("720");
  await p.getByLabel("Reset reminder").check();
  await click("Mark quote as sent");
  await expect(p.getByText(/Quote revised/)).toBeVisible();
  await click("Prepare follow-up");
  await expect(p.getByLabel("Message draft")).toHaveValue(/Hi Ronan/);
  await expect(p.getByRole("link", { name: "Send as SMS" })).toHaveAttribute(
    "href",
    /^sms:[?&]body=/,
  );
  await expect(btn(p, "Yes, I sent it")).toHaveCount(0);
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => {} },
    }),
  );
  await click("Copy message");
  await click("Yes, I sent it");
  await expect(p.getByText(/Final follow-up ·/)).toBeVisible();
  await click("Accept & schedule");
  await p.getByLabel("Start date").fill(today());
  await click("Confirm job");
  await expect(p.getByText(/Final follow-up ·/)).toHaveCount(0);

  await click("Customers");
  await expect(
    p.locator(".row").filter({ hasText: "Ronan Walsh" }),
  ).toContainText("Booked");
  await click("Jobs");
  await expect(
    p.locator(".row").filter({ hasText: "Ronan Walsh" }),
  ).toContainText("Booked");
  await click("More");
  await click("Calendar");
  await expect(
    p.locator(".row").filter({ hasText: "Ronan Walsh" }),
  ).toContainText("Job ·");
  await click("More");
  await click("Follow-ups");
  await expect(
    p.locator(".row").filter({ hasText: "Ronan Walsh" }),
  ).toContainText("Contact recorded");
  await expect(
    p
      .locator("article")
      .filter({ hasNotText: "Completed" })
      .filter({ hasText: "Ronan Walsh" }),
  ).toHaveCount(0);
  await p.locator(".row").filter({ hasText: "Ronan Walsh" }).click();
  await click("Complete job");
  await click("Mark completed");
  await click("Request review");
  await expect(p.getByLabel("Message draft")).toHaveValue(/\/review/);
  await expect(btn(p, "Yes, I sent it")).toHaveCount(0);
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => {} },
    }),
  );
  await click("Copy message");
  await click("Yes, I sent it");
  await expect(p.getByText(/Remind /).first()).toBeVisible();
  await click("Show QR code");
  await expect(p.locator(".qr>svg")).toBeVisible();
  await click("Demo");
  p.once("dialog", (d) => d.accept());
  await click("Reset demonstration");
  await expect(p.getByText("2 new enquiries")).toBeVisible();
});
test("CSV and direct customer contact", async ({ page: p }) => {
  await btn(p, "More").click();
  await btn(p, "Reports").click();
  await p.getByLabel("Range", { exact: true }).selectOption("Last 90 days");
  const dl = p.waitForEvent("download");
  await btn(p, "Export CSV").click();
  expect((await dl).suggestedFilename()).toMatch(/csv$/);
  await btn(p, "Home").click();
  await p
    .getByText(/review request/)
    .first()
    .click();
  await p.getByText("Rachel Adams").first().click();
  await expect(p.getByLabel("Message draft")).toHaveValue(/g.page/);
  await expect(p.getByLabel("Message draft")).toHaveValue(/^Hi Rachel,/);
  await expect(p.locator("main input, main select")).toHaveCount(0);
  await expect(p.getByRole("link", { name: "Send as SMS" })).toHaveAttribute(
    "href",
    /^sms:[?&]body=Hi%20Rachel.*g.page/,
  );
  await btn(p, "Back").click();
  await expect(
    p.getByRole("heading", { name: "Reviews", exact: true }),
  ).toBeVisible();
});
test("single contact selection and dialler", async ({ page: p }) => {
  await p.evaluate(() =>
    Object.defineProperty(navigator, "contacts", {
      value: {
        select: async () => [
          { name: ["Test Contact"], tel: ["+442079460123"] },
        ],
      },
    }),
  );
  await btn(p, "Customers").click();
  await btn(p, "Add customer").click();
  await btn(p, "Choose a contact").click();
  await expect(p.getByLabel("Name", { exact: true })).toHaveValue(
    "Test Contact",
  );
  await btn(p, "Save customer").click();
  await expect(p.getByRole("link", { name: "Call" })).toHaveAttribute(
    "href",
    "tel:+442079460123",
  );
});
test("guided demo exits into untouched data", async ({ page: p }) => {
  const click = (n: string) => btn(p, n).click();
  await click("Demo");
  await click("Start guided demo");
  await click("Next");
  await click("Next");
  await p.getByLabel("Quote amount").fill("850");
  await click("Mark quote as sent");
  await click("Next");
  await click("Next");
  await click("Next");
  await p.getByLabel("Start date").fill(today());
  await click("Confirm job");
  for (let i = 0; i < 5; i++) await click("Next");
  await click("Finish");
  await click("Home");
  await expect(p.getByText("€5,750")).toBeVisible();
  await expect(p.getByText("2 new enquiries")).toBeVisible();
});
test("appointment rescheduling and calendar", async ({ page: p }) => {
  await btn(p, "Add").click();
  await btn(p, "New appointment").click();
  await p.locator("select[name=cid]").selectOption("1");
  await p.locator("input[name=title]").fill("Kitchen survey");
  await btn(p, "Save appointment").click();
  await p.getByText("Kitchen survey").click();
  await p.locator("input[name=time]").fill("13:30");
  await btn(p, "Save appointment").click();
  await expect(p.getByText("13:30")).toBeVisible();
  await p.getByText("Kitchen survey").click();
  await btn(p, "Mark complete").click();
  await expect(p.getByText("Kitchen survey")).toHaveCount(0);
});
test("phone and desktop width checks", async ({ page: p }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.on("console", (item) => {
    if (item.type() === "error") errors.push(item.text());
  });
  for (const width of [320, 360, 375, 390, 412, 430, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 860 });
    for (const path of [
      "customers",
      "jobs",
      "message/j0/7",
      "calendar",
      "reports",
      "home",
    ]) {
      await p.evaluate((hash) => {
        location.hash = hash;
      }, path);
      await p.waitForFunction(
        () =>
          document.querySelector("h1")?.innerText ===
          (
            {
              home: "Today",
              customers: "Customers",
              jobs: "Jobs",
              "message/j0/7": "Request a review",
              calendar: "Calendar",
              reports: "Reports",
            } as Record<string, string>
          )[location.hash.slice(1)],
      );
      expect(
        await p.evaluate(() => document.body.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
  expect(errors).toEqual([]);
});
test("denied contact permission falls back to two fields", async ({
  page: p,
}) => {
  await p.evaluate(() =>
    Object.defineProperty(navigator, "contacts", {
      value: {
        select: async () => {
          throw new DOMException("Denied", "NotAllowedError");
        },
      },
    }),
  );
  await btn(p, "Customers").click();
  await btn(p, "Add customer").click();
  await btn(p, "Choose a contact").click();
  await expect(btn(p, "Contact file")).toBeVisible();
  await expect(p.locator("form input:visible")).toHaveCount(2);
  await p.getByLabel("Name", { exact: true }).fill("Jake");
  await p.getByLabel("Phone", { exact: true }).fill("123");
  await btn(p, "Save customer").click();
  await expect(p.locator("form [role=alert]")).toBeVisible();
});

test("generic request edits survive navigation, QR stays available", async ({
  page: p,
}) => {
  await btn(p, "Reviews").click();
  await expect(btn(p, "Show QR code")).toBeVisible();
  await btn(p, "Request a review").click();
  await expect(p.locator("main input, main select")).toHaveCount(0);
  const body = "Hi Jake, thanks! €50 & more";
  await p.getByLabel("Message draft").fill(body);
  await btn(p, "Back").click();
  await btn(p, "Request a review").click();
  await expect(p.getByLabel("Message draft")).toHaveValue(body);
  await expect(p.getByRole("link", { name: "Send as SMS" })).toHaveAttribute(
    "href",
    "sms:?body=" + encodeURIComponent(body),
  );
  await expect(btn(p, "Copy message")).toBeVisible();
});
test("unsupported browser imports one phone contact file", async ({
  page: p,
}) => {
  await btn(p, "Customers").click();
  await expect(btn(p, "Import contact")).toHaveCount(0);
  await btn(p, "Add customer").click();
  await p.locator("#contact-file").setInputFiles({
    name: "Jake.vcf",
    mimeType: "text/vcard",
    buffer: Buffer.from(
      "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Jake Test\r\nTEL;TYPE=CELL:+442079460123\r\nEND:VCARD",
    ),
  });
  await expect(p.getByLabel("Name", { exact: true })).toHaveValue("Jake Test");
  await expect(p.getByLabel("Phone", { exact: true })).toHaveValue(
    "+442079460123",
  );
});
test("all ten message types offer SMS and copy without a phone number", async ({
  page: p,
}) => {
  for (let k = 0; k < 10; k++) {
    const job =
      k === 7
        ? "j0"
        : k === 8
          ? "j11"
          : k === 4
            ? "j2"
            : k === 3
              ? "j1"
              : k === 5
                ? "j3"
                : "j4";
    await p.evaluate(
      (hash) => {
        location.hash = hash;
      },
      "message/" + job + "/" + k,
    );
    await expect(p.getByRole("link", { name: "Send as SMS" })).toHaveAttribute(
      "href",
      /^sms:\?body=/,
    );
    await expect(btn(p, "Copy message")).toBeVisible();
    await expect(p.getByLabel("Message draft")).toHaveValue(
      /Pro Brush Painters$/,
    );
    await expect(p.getByText("Add phone number")).toHaveCount(0);
    await btn(p, "Home").click();
    await expect(p.locator("h1")).toHaveText("Today");
  }
});
test("sent and received are separate decisions", async ({ page: p }) => {
  await btn(p, "Reviews").click();
  await expect(p.getByRole("link", { name: /Check reviews/ })).toHaveAttribute(
    "href",
    /google.com\/maps\/search/,
  );
  await btn(p, "Request a review").click();
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => {} },
    }),
  );
  await btn(p, "Copy message").click();
  await btn(p, "Yes, I sent it").click();
  await expect(p.getByText(/SMS request · Sent/)).toBeVisible();
  p.once("dialog", (d) => d.accept());
  await btn(p, "Confirm review received").click();
  await expect(
    p.getByText(/SMS request · Sent.*Review received/),
  ).toBeVisible();
});
test("Samsung-style fallback pastes a caller without losing a typed name", async ({
  page: p,
}) => {
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { readText: async () => "+44 20 7946 0123" },
    }),
  );
  await btn(p, "Customers").click();
  await btn(p, "Add customer").click();
  await p.getByLabel("Name", { exact: true }).fill("Jane");
  await btn(p, "Paste contact").click();
  await expect(p.getByLabel("Phone", { exact: true })).toHaveValue(
    "+442079460123",
  );
  await expect(p.getByLabel("Name", { exact: true })).toHaveValue("Jane");
});
test("clipboard denied supports manual contact paste", async ({ page: p }) => {
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        readText: async () => {
          throw Error();
        },
      },
    }),
  );
  await btn(p, "Customers").click();
  await btn(p, "Add customer").click();
  await btn(p, "Paste contact").click();
  await p.getByLabel("Paste contact details").evaluate((el) => {
    const data = new DataTransfer();
    data.setData("text/plain", "Jane Ryan\n+442079460123");
    el.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true }),
    );
  });
  await expect(p.getByLabel("Name", { exact: true })).toHaveValue("Jane Ryan");
});
test("reopen review edited through message menu", async ({ page: p }) => {
  await p.evaluate(() => (location.hash = "message/j0/0"));
  await p.getByLabel("Message type").selectOption("7");
  await p.getByLabel("Message draft").fill("Edited review");
  await btn(p, "Home").click();
  await p.goBack();
  await expect(p.getByLabel("Message draft")).toHaveValue("Edited review");
});
