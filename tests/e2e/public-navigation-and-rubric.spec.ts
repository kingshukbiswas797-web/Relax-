import fs from "node:fs";
import path from "node:path";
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
] as const;

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 375, height: 812 },
] as const;

const FORBIDDEN_PUBLIC_STRINGS = [
  "/api/admin",
  "passwordHash",
  "AUTH_SECRET",
  "CLOUDINARY_API_SECRET",
  "postgresql://",
  "internalNotes",
  "moderationNotes",
  "dedupeHash",
  "RelaxAdmin!2026",
  "RelaxStaff!2026",
];

test.describe("Public Pages Navigation, Responsive Rubric & R4 Authenticity", () => {
  for (const vp of VIEWPORTS) {
    test(`renders all 9 public pages cleanly at ${vp.name} (${vp.width}x${vp.height}) with zero errors, zero overflow, valid SlotImages, and landmarks`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const serverErrors: Array<{ url: string; status: number }> = [];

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
        }
      });

      for (const route of PUBLIC_ROUTES) {
        const res = await page.goto(route, { waitUntil: "networkidle" });
        expect(res?.status(), `Route ${route} status`).toBeLessThan(400);

        // Zero horizontal overflow
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          overflow.scrollWidth,
          `Horizontal overflow on ${route} at ${vp.name}`
        ).toBeLessThanOrEqual(overflow.innerWidth);

        // Semantic landmarks + single h1
        await expect(page.locator("header")).toBeVisible();
        await expect(page.locator("main#main-content")).toBeVisible();
        await expect(page.locator("footer")).toBeVisible();
        await expect(page.locator('a[href="#main-content"]')).toHaveCount(1);
        expect(await page.locator("h1").count()).toBe(1);
        await expect(page.locator("h1")).toBeVisible();

        // Scroll page so lazy SlotImage elements decode cleanly
        const imgCount = await page.locator("img").count();
        for (let i = 0; i < imgCount; i++) {
          const img = page.locator("img").nth(i);
          if (await img.isVisible()) {
            await img.scrollIntoViewIfNeeded();
          }
        }
        await page.waitForTimeout(150);

        const imgAudit = await page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll("img"));
          return imgs.map((img) => ({
            src: img.getAttribute("src"),
            alt: img.getAttribute("alt"),
            complete: img.complete,
            naturalWidth: img.naturalWidth,
            filter: getComputedStyle(img).filter,
          }));
        });

        for (const info of imgAudit) {
          expect(info.alt, `Missing alt on ${route} (${info.src})`).toBeTruthy();
          expect(
            info.complete && info.naturalWidth > 0,
            `Broken image on ${route}: ${info.src}`
          ).toBe(true);
          expect(
            info.filter,
            `Photography filter must be none on ${route}: ${info.src}`
          ).toBe("none");
        }

        // Public HTML leak check
        const html = await page.content();
        for (const forbidden of FORBIDDEN_PUBLIC_STRINGS) {
          expect(html, `Leaked ${forbidden} in HTML of ${route}`).not.toContain(
            forbidden
          );
        }
      }

      expect(consoleErrors, `Console errors at ${vp.name}`).toEqual([]);
      expect(pageErrors, `Page errors at ${vp.name}`).toEqual([]);
      expect(serverErrors, `5xx responses at ${vp.name}`).toEqual([]);
    });
  }

  test("enforces exact 5-color palette, Cormorant Garamond + DM Sans typography, reduced-motion, and LocalBusiness JSON-LD", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });

    const styles = await page.evaluate(async () => {
      await document.fonts.ready;
      const bodyStyle = getComputedStyle(document.body);
      const h1Style = getComputedStyle(document.querySelector("h1")!);
      const footerStyle = getComputedStyle(document.querySelector("footer")!);
      const ctaEl = document.querySelector('header a[href="/dining#reserve"]')!;
      const ctaStyle = getComputedStyle(ctaEl);
      const rootStyle = getComputedStyle(document.documentElement);

      return {
        bodyBg: bodyStyle.backgroundColor,
        bodyColor: bodyStyle.color,
        bodyFont: bodyStyle.fontFamily,
        h1Font: h1Style.fontFamily,
        footerBg: footerStyle.backgroundColor,
        ctaBg: ctaStyle.backgroundColor,
        varMocha: rootStyle.getPropertyValue("--color-mocha").trim().toUpperCase(),
        varOat: rootStyle.getPropertyValue("--color-oat").trim().toUpperCase(),
        varRust: rootStyle.getPropertyValue("--color-rust").trim().toUpperCase(),
        varSage: rootStyle.getPropertyValue("--color-sage").trim().toUpperCase(),
        varInk: rootStyle.getPropertyValue("--color-ink").trim().toUpperCase(),
      };
    });

    // Exact 5-color palette
    expect(styles.varMocha).toBe("#4A3728");
    expect(styles.varOat).toBe("#F5EFE6");
    expect(styles.varRust).toBe("#A44A3F");
    expect(styles.varSage).toBe("#7B8B6F");
    expect(styles.varInk).toBe("#2A2A2A");

    expect(styles.bodyBg).toBe("rgb(245, 239, 230)");
    expect(styles.bodyColor).toBe("rgb(42, 42, 42)");
    expect(styles.footerBg).toBe("rgb(74, 55, 40)");
    expect(styles.ctaBg).toBe("rgb(164, 74, 63)");

    // Editorial serif + clean sans-serif pairing
    expect(styles.h1Font.toLowerCase()).toContain("cormorant garamond");
    expect(styles.bodyFont.toLowerCase()).toContain("dm sans");

    // LocalBusiness JSON-LD without fabricated aggregateRating when 0 reviews exist
    const jsonLdRaw = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(jsonLdRaw).toBeTruthy();
    const jsonLd = JSON.parse(jsonLdRaw!) as Record<string, unknown>;
    expect(jsonLd["@type"]).toEqual(["Restaurant", "LodgingBusiness"]);
    expect((jsonLd.address as Record<string, unknown>)?.addressLocality).toBe("Tehatta");
    expect(jsonLd.aggregateRating).toBeUndefined();

    // Reduced-motion compliance
    await page.emulateMedia({ reducedMotion: "reduce" });
    const reducedMotion = await page.evaluate(() => {
      const htmlStyle = getComputedStyle(document.documentElement);
      const ctaStyle = getComputedStyle(
        document.querySelector('header a[href="/dining#reserve"]')!
      );
      return {
        scrollBehavior: htmlStyle.scrollBehavior,
        transitionDuration: ctaStyle.transitionDuration,
      };
    });
    expect(reducedMotion.scrollBehavior).toBe("auto");
    const durationSeconds = Number.parseFloat(reducedMotion.transitionDuration);
    expect(Number.isFinite(durationSeconds)).toBe(true);
    expect(durationSeconds).toBeLessThanOrEqual(0.0001);
  });

  test("provides unobstructed mobile navigation drawer (Escape close) and header CTA at 375x812", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/", { waitUntil: "networkidle" });

    const headerCta = page.locator('header a[href="/dining#reserve"]');
    await expect(headerCta).toBeVisible();
    const ctaBox = await headerCta.boundingBox();
    expect(ctaBox).not.toBeNull();
    expect(ctaBox!.x + ctaBox!.width).toBeLessThanOrEqual(375);

    const openBtn = page.getByRole("button", { name: "Open navigation menu" });
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(mobileNav).toBeVisible();
    await expect(mobileNav.getByRole("link", { name: "Menu" })).toBeVisible();
    await expect(mobileNav.getByRole("link", { name: "Rooms" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(mobileNav).toBeHidden();
    await expect(openBtn).toHaveAttribute("aria-expanded", "false");
  });

  test("upholds R4 authenticity on fresh seeded data and zero secret/admin leaks in .next/static/chunks", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Menu: null prices show honest fallback
    await page.goto("/menu", { waitUntil: "networkidle" });
    await expect(page.getByText("Price available on request").first()).toBeVisible();

    // Rooms: null tariffs & counts show honest fallback
    await page.goto("/rooms", { waitUntil: "networkidle" });
    await expect(page.getByText("Tariff shared on enquiry").first()).toBeVisible();
    await expect(page.getByText("Unit availability confirmed on enquiry").first()).toBeVisible();

    // Reviews: 0 seeded reviews shows honest empty invitation
    await page.goto("/reviews", { waitUntil: "networkidle" });
    await expect(page.getByText("Awaiting First Published Review")).toBeVisible();
    await expect(page.getByText("No published guest reviews yet")).toBeVisible();

    // Bar & Social: no fabricated alcohol/beverage price lists
    await page.goto("/bar-social", { waitUntil: "networkidle" });
    const barBody = (await page.locator("main").innerText()).toLowerCase();
    for (const term of ["whisky", "vodka", "cocktail", "beer", "wine", "₹"]) {
      expect(barBody).not.toContain(term);
    }

    // Footer plain anchor to Staff Portal (no Next.js prefetch)
    const staffLink = page.locator('footer a[href="/admin/login"]');
    await expect(staffLink).toBeVisible();

    // Verify scripts actually loaded on public routes never contain admin UI or private fields
    const loadedPublicChunkUrls = new Set<string>();
    page.on("response", (res) => {
      const url = res.url();
      if (url.includes("/_next/static/chunks/") && url.endsWith(".js")) {
        loadedPublicChunkUrls.add(url);
      }
    });
    for (const pubRoute of ["/", "/menu", "/dining", "/rooms", "/reviews", "/contact"]) {
      await page.goto(pubRoute, { waitUntil: "networkidle" });
    }
    for (const chunkUrl of loadedPublicChunkUrls) {
      const jsRes = await page.request.get(chunkUrl);
      const jsText = await jsRes.text();
      for (const forbidden of [
        ...FORBIDDEN_PUBLIC_STRINGS,
        "AdminDashboardShell",
        "EnquiriesManagerPanel",
      ]) {
        expect(
          jsText,
          `Public JS chunk ${chunkUrl} leaked '${forbidden}'`
        ).not.toContain(forbidden);
      }
    }

    // Scan ALL built client JS chunks on disk for zero secrets, passwordHash, or /api/admin strings
    const GLOBAL_CHUNK_SECRETS = [
      "/api/admin",
      "passwordHash",
      "AUTH_SECRET",
      "CLOUDINARY_API_SECRET",
      "postgresql://",
      "dedupeHash",
      "RelaxAdmin!2026",
      "RelaxStaff!2026",
    ];
    const chunksDir = path.resolve(process.cwd(), ".next/static/chunks");
    if (fs.existsSync(chunksDir)) {
      const stack = [chunksDir];
      while (stack.length > 0) {
        const current = stack.pop()!;
        for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
          const full = path.join(current, entry.name);
          if (entry.isDirectory()) {
            stack.push(full);
          } else if (entry.name.endsWith(".js")) {
            const content = fs.readFileSync(full, "utf8");
            for (const forbidden of GLOBAL_CHUNK_SECRETS) {
              expect(
                content,
                `Secret/admin string '${forbidden}' found in client chunk ${entry.name}`
              ).not.toContain(forbidden);
            }
          }
        }
      }
    }
  });

  test("mobile bottom navigation bar behaves cleanly across 320px, 375px, 767px, 768px, 1440px, overlays, footer, and admin", async ({
    page,
  }) => {
    const bottomNav = page.locator('nav[aria-label="Mobile quick navigation"]');

    // Visible on smartphone viewports (320px, 375px, 767px) with zero horizontal overflow
    for (const width of [320, 375, 767]) {
      await page.setViewportSize({ width, height: 812 });
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(bottomNav).toBeVisible();

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Horizontal overflow at ${width}px`
      ).toBeLessThanOrEqual(overflow.innerWidth);

      const links = bottomNav.locator("a");
      await expect(links).toHaveCount(5);
      await expect(links.nth(0)).toHaveAttribute("aria-current", "page");
    }

    // Hidden on tablet (768px) and desktop (1440px)
    for (const width of [768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(bottomNav).toBeHidden();
    }

    // Navigation, active state updates, footer clickability, keyboard focus hide/restore, and overlay z-index at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/", { waitUntil: "networkidle" });

    await bottomNav.getByRole("link", { name: "Menu" }).click();
    await page.waitForURL("**/menu");
    await expect(
      bottomNav.getByRole("link", { name: "Menu" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      bottomNav.getByRole("link", { name: "Home" })
    ).not.toHaveAttribute("aria-current", "page");

    // Last footer link ("Staff Portal") must be scrollable into view and not covered by the bottom bar
    const staffPortalLink = page.locator("footer").getByRole("link", { name: "Staff Portal" });
    await staffPortalLink.scrollIntoViewIfNeeded();
    await expect(staffPortalLink).toBeVisible();
    const linkBox = await staffPortalLink.boundingBox();
    const navBox = await bottomNav.boundingBox();
    expect(linkBox).toBeTruthy();
    expect(navBox).toBeTruthy();
    if (linkBox && navBox) {
      expect(linkBox.y + linkBox.height).toBeLessThanOrEqual(navBox.y);
    }

    // Hamburger drawer overlay sits above the bottom bar
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const drawerDialog = page.getByRole("dialog", { name: "Mobile navigation" });
    await expect(drawerDialog).toBeVisible();
    const zCheck = await page.evaluate(() => {
      const navEl = document.querySelector('nav[aria-label="Mobile quick navigation"]');
      const drawerEl = document.querySelector('[role="dialog"][aria-label="Mobile navigation"]');
      return {
        navZ: navEl ? Number(getComputedStyle(navEl).zIndex) : 0,
        drawerZ: drawerEl ? Number(getComputedStyle(drawerEl).zIndex) : 0,
      };
    });
    expect(zCheck.drawerZ).toBeGreaterThan(zCheck.navZ);
    await drawerDialog.getByRole("button", { name: "Close navigation menu" }).click();
    await expect(drawerDialog).toBeHidden();

    // Gallery lightbox overlay sits above the bottom bar
    await bottomNav.getByRole("link", { name: "Gallery" }).click();
    await page.waitForURL("**/gallery");
    await expect(
      bottomNav.getByRole("link", { name: "Gallery" })
    ).toHaveAttribute("aria-current", "page");
    const firstGalleryButton = page.locator("main button").filter({ has: page.locator("img") }).first();
    if (await firstGalleryButton.count()) {
      await firstGalleryButton.click();
      const lightbox = page.locator('[role="dialog"][aria-label^="Gallery photo viewer"]');
      await expect(lightbox).toBeVisible();
      const lightboxZ = await page.evaluate(() => {
        const navEl = document.querySelector('nav[aria-label="Mobile quick navigation"]');
        const lbEl = document.querySelector('[role="dialog"][aria-label^="Gallery photo viewer"]');
        return {
          navZ: navEl ? Number(getComputedStyle(navEl).zIndex) : 0,
          lbZ: lbEl ? Number(getComputedStyle(lbEl).zIndex) : 0,
        };
      });
      expect(lightboxZ.lbZ).toBeGreaterThan(lightboxZ.navZ);
      await lightbox.getByRole("button", { name: "Close lightbox" }).click();
      await expect(lightbox).toBeHidden();
    }

    // Contact page: keyboard-opening input hides the bottom bar, blurring restores it
    await bottomNav.getByRole("link", { name: "Contact" }).click();
    await page.waitForURL("**/contact");
    await expect(
      bottomNav.getByRole("link", { name: "Contact" })
    ).toHaveAttribute("aria-current", "page");

    const nameInput = page.locator("main input, main textarea").first();
    await nameInput.focus();
    await expect(bottomNav).toHaveAttribute("aria-hidden", "true");
    await nameInput.blur();
    await expect(bottomNav).not.toHaveAttribute("aria-hidden", "true");

    // Hidden on /admin/login
    await page.goto("/admin/login", { waitUntil: "networkidle" });
    await expect(bottomNav).toHaveCount(0);
  });
});
