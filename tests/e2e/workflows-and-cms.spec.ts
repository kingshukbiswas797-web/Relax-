import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = (
  process.env.SEED_ADMIN_EMAIL || "admin@relaxtehatta.local"
).toLowerCase();
const ADMIN_PASSWORD =
  process.env.SEED_ADMIN_PASSWORD || "ChangeMeAdmin!2026";
const STAFF_EMAIL = (
  process.env.SEED_STAFF_EMAIL || "staff@relaxtehatta.local"
).toLowerCase();
const STAFF_PASSWORD =
  process.env.SEED_STAFF_PASSWORD || "ChangeMeStaff!2026";

function getIstDateOffset(daysAhead: number): string {
  const istToday = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const d = new Date(`${istToday}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

test.describe("Interactive guest workflows & Admin CMS moderation", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "Stateful DB round-trip runs once on desktop project to keep public seed state clean across viewports"
    );
  });

  test("filters /menu by category, dietary preference, and search", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "networkidle" });

    // Category filter: Biryani
    const categoryGroup = page.getByRole("group", { name: "Menu categories" });
    await categoryGroup.getByRole("button", { name: /Biryani/i }).click();
    await expect(page.getByText("Relax Signature Chicken Dum Biryani")).toBeVisible();
    await expect(page.getByText("Paneer Butter Masala")).toBeHidden();

    // Dietary filter: Vegetarian
    const dietaryGroup = page.getByRole("group", { name: "Dietary preference" });
    await dietaryGroup.getByRole("button", { name: "Vegetarian", exact: true }).click();
    await expect(page.getByText("Subz Handi Dum Biryani")).toBeVisible();
    await expect(page.getByText("Relax Signature Chicken Dum Biryani")).toBeHidden();

    // Reset + Search
    await page.getByRole("button", { name: "Reset" }).click();
    const searchInput = page.getByLabel("Search dishes");
    await searchInput.fill("Paneer");
    await expect(page.getByText("Paneer Butter Masala")).toBeVisible();
    await expect(page.getByText("Price to be updated in CMS").first()).toBeVisible();
  });

  test("submits TableReservationForm on /dining and shows RLX-TB reference", async ({
    page,
  }) => {
    await page.goto("/dining", { waitUntil: "networkidle" });

    await page.locator("#res-guestName").fill("Ananya Chatterjee");
    await page.locator("#res-contactNumber").fill("+91 98765 44110");
    await page.locator("#res-preferredDate").fill(getIstDateOffset(2));
    await page.locator("#res-preferredTime").selectOption("8:00 PM");
    await page.locator("#res-guestsCount").fill("4");
    await page.locator("#res-additionalRequests").fill("Quiet family table if available.");

    await page.getByRole("button", { name: "Send Table Enquiry" }).click();

    await expect(
      page.getByText("Enquiry received — Pending confirmation by Relax staff")
    ).toBeVisible();
    await expect(page.getByText(/^RLX-TB-\d{8}-[A-F0-9]{6}$/)).toBeVisible();
  });

  test("checks room availability, submits RoomEnquiryForm, and surfaces 409 duplicate warning", async ({
    page,
  }) => {
    await page.goto("/rooms", { waitUntil: "networkidle" });

    const checkIn = getIstDateOffset(5);
    const checkOut = getIstDateOffset(7);
    await page.locator("#room-checkInDate").fill(checkIn);
    await page.locator("#room-checkOutDate").fill(checkOut);

    await page.getByRole("button", { name: "Check Availability" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Dates are open for enquiry" })
    ).toBeVisible();

    await page.locator("#room-guestName").fill("Subhajit Sen");
    await page.locator("#room-contactNumber").fill("+91 98765 44220");
    await page.locator("#room-guestsCount").fill("2");

    await page.getByRole("button", { name: "Submit Room Enquiry" }).click();

    await expect(
      page.getByText("Enquiry received — Pending confirmation by Relax staff")
    ).toBeVisible();
    await expect(page.getByText(/^RLX-RM-\d{8}-[A-F0-9]{6}$/)).toBeVisible();

    // Submit duplicate for same room + dates + phone -> 409 conflict surfaced cleanly
    await page.getByRole("button", { name: "Submit Another Room Enquiry" }).click();
    await page.locator("#room-checkInDate").fill(checkIn);
    await page.locator("#room-checkOutDate").fill(checkOut);
    await page.locator("#room-guestName").fill("Subhajit Sen");
    await page.locator("#room-contactNumber").fill("+91 98765 44220");
    await page.locator("#room-guestsCount").fill("2");

    await page.getByRole("button", { name: "Submit Room Enquiry" }).click();
    await expect(page.getByText(/An active enquiry \(RLX-RM-/).first()).toBeVisible();
  });

  test("filters /gallery tabs and navigates GalleryLightbox with ArrowRight and Escape", async ({
    page,
  }) => {
    await page.goto("/gallery", { waitUntil: "networkidle" });

    await page.getByRole("tab", { name: "Biryani", exact: true }).click();
    await expect(page.getByText("Signature Dum Biryani")).toBeVisible();

    await page.getByRole("tab", { name: "All", exact: true }).click();
    await expect(page.locator("article button").first()).toBeVisible();

    await page.locator("article button").first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/^1 of \d+$/)).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText(/^2 of \d+$/)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("submits ContactForm on /contact and displays RLX-CT reference", async ({
    page,
  }) => {
    await page.goto("/contact", { waitUntil: "networkidle" });

    await page.locator("#contact-senderName").fill("Sourav Mukherjee");
    await page.locator("#contact-contactNumber").fill("+91 98765 44330");
    await page.locator("#contact-subject").fill("Family dinner enquiry");
    await page
      .locator("#contact-message")
      .fill("Planning a family celebration dinner for 14 guests this weekend.");

    await page.getByRole("button", { name: "Send Message" }).click();

    await expect(
      page.getByText("Message received — Pending review by Relax staff")
    ).toBeVisible();
    await expect(page.getByText(/^RLX-CT-\d{8}-[A-F0-9]{6}$/)).toBeVisible();
  });

  test("completes review submission -> Admin moderation -> public display -> Staff RBAC parity", async ({
    page,
  }) => {
    const guestName = "E2E Guest Subham";
    const comment =
      "Authentic slow-cooked dum biryani and peaceful cottage seating in Tehatta.";

    // 1. Submit review on /reviews
    await page.goto("/reviews", { waitUntil: "networkidle" });
    await page.locator("#rev-guestName").fill(guestName);
    await page.locator("#rev-guestLocation").fill("Tehatta");
    await page.getByRole("button", { name: "Rate 5 out of 5 stars" }).click();
    await page.locator("#rev-comment").fill(comment);
    await page.getByRole("button", { name: "Submit Review" }).click();

    await expect(page.getByText("Thank you for sharing your experience")).toBeVisible();
    await expect(page.getByText("Pending Moderation")).toBeVisible();

    // Reload /reviews and confirm pending review does NOT appear publicly yet
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText(guestName)).toBeHidden();

    // 2. Log in as ADMIN at /admin/login
    await page.goto("/admin/login", { waitUntil: "networkidle" });
    await page.getByLabel("Staff or Admin Email").fill(ADMIN_EMAIL);
    await page.getByLabel("Password").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByText("Operations Overview")).toBeVisible();
    await expect(page.getByText("Pending Guest Reviews")).toBeVisible();

    // Approve pending review
    await page.getByRole("button", { name: "Reviews" }).first().click();
    await expect(page.getByText("Guest Reviews Moderation")).toBeVisible();
    await expect(page.getByText(guestName)).toBeVisible();

    const reviewCard = page.locator("div").filter({ hasText: guestName }).filter({
      has: page.getByRole("button", { name: "Approve" }),
    }).last();
    await reviewCard.getByRole("button", { name: "Approve" }).click();
    await expect(reviewCard.getByRole("button", { name: "Approve" })).toBeHidden();
    await expect(page.getByText(`Updated review by ${guestName}`)).toBeVisible();

    // 3. Confirm approved review now renders publicly on /reviews
    await page.goto("/reviews", { waitUntil: "networkidle" });
    await expect(page.getByText(guestName)).toBeVisible();
    await expect(page.getByText(comment)).toBeVisible();

    // 4. Logout as ADMIN and log in as STAFF to verify RBAC UI restrictions
    await page.goto("/admin", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.getByLabel("Staff or Admin Email").fill(STAFF_EMAIL);
    await page.getByLabel("Password").fill(STAFF_PASSWORD);
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // Reviews tab: STAFF sees "Delete: ADMIN only" and NO Delete button
    await page.getByRole("button", { name: "Reviews" }).first().click();
    await expect(page.getByText("Delete: ADMIN only")).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);

    // Content & Settings tab: STAFF sees ADMIN ONLY lock notice for Business Info / Social Links
    await page.getByRole("button", { name: "Content & Settings" }).first().click();
    await expect(
      page.getByText("Business Info, Social Links & Global SEO")
    ).toBeVisible();
    await expect(
      page.getByText(/You are signed in with a STAFF account/i)
    ).toBeVisible();

    // Admin Users tab: STAFF sees ADMIN Only lock screen and no Add User button
    await page.getByRole("button", { name: "Admin Users" }).first().click();
    await expect(
      page.getByText("Admin Users & Roles (ADMIN Only)")
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Add User/i })).toHaveCount(0);

    // 5. Clean up test review as ADMIN so /reviews remains clean for tablet/mobile viewports
    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.getByLabel("Staff or Admin Email").fill(ADMIN_EMAIL);
    await page.getByLabel("Password").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("button", { name: "Reviews" }).first().click();
    await expect(page.getByText(guestName)).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Delete" }).first().click();
    await expect(page.getByRole("heading", { name: guestName })).toBeHidden();
  });
});
