import { expect, test } from "@playwright/test";

const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/menu",
  "/dining",
  "/rooms",
  "/bar-social",
  "/gallery",
  "/reviews",
  "/contact",
  "/admin/login",
] as const;

test.describe("Public pages & responsive rendering across viewports", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`renders ${route} with zero errors, no overflow, loaded SlotImages & brand palette`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const serverErrors: Array<{ url: string; status: number }> = [];
      const notFoundUrls: string[] = [];

      page.on("console", (msg) => {
        if (msg.type() === "error") {
          consoleErrors.push(msg.text());
        }
      });
      page.on("pageerror", (err) => {
        pageErrors.push(err.message);
      });
      page.on("response", (res) => {
        if (res.status() >= 500) {
          serverErrors.push({ url: res.url(), status: res.status() });
        } else if (res.status() === 404) {
          notFoundUrls.push(res.url());
        }
      });

      const response = await page.goto(route, { waitUntil: "networkidle" });
      expect(response?.status()).toBeLessThan(400);

      // Single visible h1
      await expect(page.locator("h1").first()).toBeVisible();

      // Zero horizontal overflow
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

      // Brand palette tokens applied on body (#F5EFE6 / #2A2A2A)
      const bodyStyles = await page.evaluate(() => {
        const cs = window.getComputedStyle(document.body);
        return {
          bg: cs.backgroundColor,
          color: cs.color,
          fontFamily: cs.fontFamily,
        };
      });
      expect(bodyStyles.bg).toBe("rgb(245, 239, 230)");
      expect(bodyStyles.color).toBe("rgb(42, 42, 42)");
      expect(bodyStyles.fontFamily.length).toBeGreaterThan(0);

      // Scroll through page so lazy-loaded SlotImages load, then verify all visible imgs
      const imgCount = await page.locator("img:visible").count();
      for (let i = 0; i < imgCount; i += 1) {
        const img = page.locator("img:visible").nth(i);
        await img.scrollIntoViewIfNeeded();
        await expect
          .poll(
            async () =>
              img.evaluate((el) => {
                const htmlImg = el as HTMLImageElement;
                return {
                  complete: htmlImg.complete,
                  naturalWidth: htmlImg.naturalWidth,
                  filter: window.getComputedStyle(htmlImg).filter,
                };
              }),
            { timeout: 10_000 }
          )
          .toMatchObject({
            complete: true,
            filter: "none",
          });
        const dims = await img.evaluate(
          (el) => (el as HTMLImageElement).naturalWidth
        );
        expect(dims).toBeGreaterThan(0);
      }

      expect(notFoundUrls, `404 URLs on ${route}`).toEqual([]);
      expect(consoleErrors, `Console errors on ${route}`).toEqual([]);
      expect(pageErrors, `Page errors on ${route}`).toEqual([]);
      expect(serverErrors, `HTTP 5xx errors on ${route}`).toEqual([]);
    });
  }

  test("enforces R5 content authenticity on seeded pages", async ({ page }) => {
    // /menu shows honest unpriced state, never fabricated ₹ numbers
    await page.goto("/menu", { waitUntil: "networkidle" });
    await expect(page.getByText("Price to be updated in CMS").first()).toBeVisible();
    const menuText = await page.locator("main").innerText();
    expect(menuText).not.toMatch(/₹\s*\d+/);

    // /rooms shows honest tariff & availability notices
    await page.goto("/rooms", { waitUntil: "networkidle" });
    await expect(page.getByText("Tariff available on enquiry").first()).toBeVisible();
    await expect(page.getByText("Availability confirmed on enquiry").first()).toBeVisible();

    // /reviews shows honest empty invitation (zero pre-seeded reviews)
    await page.goto("/reviews", { waitUntil: "networkidle" });
    await expect(page.getByText("No guest reviews published yet")).toBeVisible();

    // /contact shows honest unconfigured notices for WhatsApp & opening hours
    await page.goto("/contact", { waitUntil: "networkidle" });
    await expect(page.getByText("Hours to be confirmed").first()).toBeVisible();
    await expect(
      page.getByText("WhatsApp number to be configured in CMS")
    ).toBeVisible();
  });

  test("redirects unauthenticated /admin requests to /admin/login", async ({ page }) => {
    await page.goto("/admin", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("heading", { name: /Relax Staff & Admin Portal/i })).toBeVisible();
  });
});
