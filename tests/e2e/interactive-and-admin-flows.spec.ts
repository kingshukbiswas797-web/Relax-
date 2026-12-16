import { expect, test } from "@playwright/test";

function futureIstDate(daysAhead: number): string {
  const target = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}

test.describe("Interactive Flows, Gallery Lightbox & End-to-End Admin CMS", () => {
  test("filters /menu by category, dietary type, and search query", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "networkidle" });

    // Category filter: Biryani
    await page.getByRole("tab", { name: /^Biryani/i }).click();
    await expect(
      page.getByRole("heading", { name: "Relax Signature Mutton Dum Biryani" })
    ).toBeVisible();

    // Category filter: Tandoor
    await page.getByRole("tab", { name: /^Tandoor/i }).click();
    await expect(
      page.getByRole("heading", { name: "Murgh Malai Kebab" })
    ).toBeVisible();

    // Reset to All Categories + Dietary Veg + Search "Paneer"
    await page.getByRole("tab", { name: /^All Categories/i }).click();
    await page.getByRole("button", { name: "Veg", exact: true }).click();
    await page.getByLabel("Search menu dishes").fill("Paneer");
    await page.getByRole("button", { name: "Search", exact: true }).click();

    await expect(
      page.getByRole("heading", { name: "Paneer Butter Masala" })
    ).toBeVisible();
  });

  test("filters /gallery categories and operates GalleryLightbox via keyboard (ArrowRight, ArrowLeft, Escape)", async ({
    page,
  }) => {
    await page.goto("/gallery", { waitUntil: "networkidle" });

    // Filter to Cottage Dining
    await page.getByRole("tab", { name: /^Cottage Dining/i }).click();
    await expect(page.getByText(/Showing 1 of 1 photo/i)).toBeVisible();

    // Back to All and open Lightbox
    await page.getByRole("tab", { name: /^All/i }).click();
    await expect(page.getByText(/Showing 9 of 9 photos/i)).toBeVisible();

    await page
      .locator('button[aria-label*="in lightbox"]')
      .first()
      .click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("1 of 9")).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText("2 of 9")).toBeVisible();

    await page.keyboard.press("ArrowLeft");
    await expect(dialog.getByText("1 of 9")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("submits Table Reservation (with duplicate conflict), Room Stay Enquiry, Contact Message, and moderated Review", async ({
    page,
  }) => {
    const reserveDate = futureIstDate(4);
    const checkIn = futureIstDate(6);
    const checkOut = futureIstDate(8);

    // 1. /dining -> TableReservationForm + duplicate check
    await page.goto("/dining", { waitUntil: "networkidle" });
    const diningForm = page.locator("#reserve form");
    await diningForm.locator('input[name="guestName"]').fill("Anirban Chatterjee");
    await diningForm.locator('input[name="guestPhone"]').fill("9876543210");
    await diningForm.locator('input[name="reservationDate"]').fill(reserveDate);
    await diningForm.locator('select[name="preferredTimeSlot"]').selectOption("7:30 PM - Dinner");
    await diningForm.locator('input[name="partySize"]').fill("4");
    await diningForm.getByRole("button", { name: "Request Table Enquiry" }).click();

    const diningConfirm = diningForm.locator('[role="status"]');
    await expect(diningConfirm).toBeVisible();
    await expect(diningConfirm).toContainText(/Enquiry received \(Ref: RLX-TB-/);
    await expect(diningConfirm).toContainText("pending team confirmation");
    await expect(diningConfirm).not.toContainText("Booking confirmed!");

    // Re-submit duplicate -> structured 409 conflict alert
    await diningForm.getByRole("button", { name: "Request Table Enquiry" }).click();
    const diningAlert = diningForm.locator('[role="alert"]');
    await expect(diningAlert).toBeVisible();
    await expect(diningAlert).toContainText(/Duplicate or Unavailable Enquiry/i);

    // 2. /rooms -> Check Dates + RoomEnquiryForm
    await page.goto("/rooms", { waitUntil: "networkidle" });
    await page.locator('input[name="availabilityCheckIn"]').fill(checkIn);
    await page.locator('input[name="availabilityCheckOut"]').fill(checkOut);
    await page.getByRole("button", { name: "Check Dates" }).click();
    await expect(
      page.getByText("Availability confirmed by team on enquiry").first()
    ).toBeVisible();

    const roomForm = page.locator("#enquire form");
    await roomForm.locator('input[name="guestName"]').fill("Priyanka Sen");
    await roomForm.locator('input[name="guestPhone"]').fill("9830011223");
    await roomForm.locator('input[name="guestEmail"]').fill("priyanka@example.com");
    await roomForm.locator('input[name="checkInDate"]').fill(checkIn);
    await roomForm.locator('input[name="checkOutDate"]').fill(checkOut);
    await roomForm.locator('input[name="adultsCount"]').fill("2");
    await roomForm.getByRole("button", { name: "Submit Stay Enquiry" }).click();

    const roomConfirm = roomForm.locator('[role="status"]');
    await expect(roomConfirm).toBeVisible();
    await expect(roomConfirm).toContainText(/Enquiry received \(Ref: RLX-RM-/);
    await expect(roomConfirm).toContainText("pending team confirmation");

    // 3. /contact -> ContactForm
    await page.goto("/contact", { waitUntil: "networkidle" });
    const contactForm = page.locator("main form");
    await contactForm.locator('input[name="senderName"]').fill("Subhankar Das");
    await contactForm.locator('input[name="senderPhone"]').fill("9876500112");
    await contactForm.locator('input[name="subject"]').fill("Garden Lawn Family Dinner");
    await contactForm
      .locator('textarea[name="message"]')
      .fill("Would like to know evening seating options for 12 family members.");
    await contactForm.getByRole("button", { name: "Send Message" }).click();

    await expect(contactForm.locator('[role="status"]')).toContainText(
      "Message received — pending team follow-up"
    );

    // 4. /reviews -> ReviewForm (stays hidden from public until moderated)
    await page.goto("/reviews", { waitUntil: "networkidle" });
    const reviewForm = page.locator("#submit-review form");
    await reviewForm.locator('input[name="guestName"]').fill("Sayan Mukherjee");
    await reviewForm.locator('input[name="guestLocation"]').fill("Tehatta");
    await reviewForm.locator('select[name="visitContext"]').selectOption("Cottage Dining");
    await reviewForm.getByRole("radio", { name: "4 stars" }).click();
    await reviewForm.locator('input[name="title"]').fill("Peaceful Cottage Dinner");
    await reviewForm
      .locator('textarea[name="comment"]')
      .fill("Warm hospitality in Tehatta, calm cottage dining, and delicious dum biryani.");
    await reviewForm.getByRole("button", { name: "Submit Review" }).click();

    await expect(reviewForm.locator('[role="status"]')).toContainText(
      "Review submitted — pending moderation"
    );

    // Reload /reviews and verify unmoderated review is NOT visible publicly
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText("Peaceful Cottage Dinner")).toHaveCount(0);
    await expect(page.getByText("Awaiting First Published Review")).toBeVisible();
  });

  test("enforces STAFF vs ADMIN RBAC in /admin, moderates review, updates enquiry & settings, and verifies live public updates", async ({
    page,
  }) => {
    const staffEmail = process.env.SEED_STAFF_EMAIL || "staff@relaxtehatta.local";
    const staffPassword = process.env.SEED_STAFF_PASSWORD || "RelaxStaff!2026";
    const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@relaxtehatta.local";
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "RelaxAdmin!2026";

    // 1. Login as STAFF
    await page.goto("/admin/login", { waitUntil: "networkidle" });
    await page.locator('input[name="email"]').fill(staffEmail);
    await page.locator('input[name="password"]').fill(staffPassword);
    await page.getByRole("button", { name: /Sign In to Dashboard/i }).click();

    await page.waitForURL("**/admin");
    await expect(page.getByText("Hospitality Management Dashboard")).toBeVisible();
    await expect(page.getByText("STAFF", { exact: true }).first()).toBeVisible();

    // STAFF must NOT see Users & Roles tab
    await expect(page.getByRole("button", { name: /Users & Roles/i })).toHaveCount(0);

    // Sign out
    await page.getByRole("button", { name: /Sign Out/i }).click();
    await page.waitForURL("**/admin/login");

    // 2. Login as ADMIN
    await page.locator('input[name="email"]').fill(adminEmail);
    await page.locator('input[name="password"]').fill(adminPassword);
    await page.getByRole("button", { name: /Sign In to Dashboard/i }).click();

    await page.waitForURL("**/admin");
    await expect(page.getByText("ADMIN", { exact: true }).first()).toBeVisible();
    await expect(
      page.locator("nav button", { hasText: "Users & Roles" })
    ).toBeVisible();

    // 3. Moderate pending review -> Approve
    await page.locator("nav button", { hasText: "Reviews" }).click();
    await expect(page.getByText("Peaceful Cottage Dinner")).toBeVisible();
    await page.getByRole("button", { name: "Approve" }).first().click();
    await expect(page.getByText("APPROVED", { exact: true }).first()).toBeVisible();

    // 4. Inspect incoming Room, Table & Contact enquiries and update status + internal notes
    await page.locator("nav button", { hasText: "Enquiries" }).click();
    await expect(page.getByText("Priyanka Sen")).toBeVisible();

    await page.getByRole("button", { name: /Table Reservations/i }).click();
    await expect(page.getByText("Anirban Chatterjee")).toBeVisible();
    await page.getByRole("button", { name: "Update" }).first().click();

    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();
    await modal.getByLabel("Follow-up Status").selectOption("CONTACTED");
    await modal
      .getByLabel(/Internal Staff Notes/i)
      .fill("Called Anirban; confirmed 7:30 PM seating.");
    await modal.getByRole("button", { name: "Save Update" }).click();
    await expect(modal).toBeHidden();
    await expect(
      page.getByText("Called Anirban; confirmed 7:30 PM seating.")
    ).toBeVisible();

    await page.getByRole("button", { name: /Contact Messages/i }).click();
    await expect(page.getByText("Subhankar Das")).toBeVisible();

    // 5. Update business phone & opening hours in Content & Settings
    await page.locator("nav button", { hasText: "Content & Settings" }).click();
    await page.getByLabel("Primary Phone").fill("+91 98765 43210");
    await page.getByRole("button", { name: "Save Business Details" }).click();
    await expect(page.getByText("Business details saved").first()).toBeVisible();

    await page
      .getByRole("button", { name: "Opening Hours & Social Links" })
      .click();
    await page.getByRole("button", { name: "Add Hours Row" }).click();
    await page.getByRole("button", { name: "Save Hours & Social Links" }).click();
    await expect(
      page.getByText("Opening hours & social links saved").first()
    ).toBeVisible();

    // 6. Verify live public site reflects approved review + updated phone & hours (with zero leaked internal notes!)
    await page.goto("/reviews", { waitUntil: "networkidle" });
    await expect(page.getByText("Peaceful Cottage Dinner")).toBeVisible();
    await expect(page.getByText("Sayan Mukherjee")).toBeVisible();
    await expect(page.getByText("Based on 1 moderated guest review.")).toBeVisible();

    await page.goto("/contact", { waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("+91 98765 43210");
    await expect(page.locator("footer")).toContainText("11:00 AM");
    expect(await page.content()).not.toContain(
      "Called Anirban; confirmed 7:30 PM seating."
    );
  });
});
