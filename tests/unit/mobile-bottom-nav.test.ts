import { describe, expect, it } from "vitest";
import {
  isActiveBottomNavRoute,
  isAdminRoute,
} from "@/components/layout/MobileBottomNav";

describe("MobileBottomNav route helpers", () => {
  it("matches '/' only for Home", () => {
    expect(isActiveBottomNavRoute("/", "/")).toBe(true);
    expect(isActiveBottomNavRoute("/menu", "/")).toBe(false);
    expect(isActiveBottomNavRoute("/rooms", "/")).toBe(false);
  });

  it("matches exact routes and nested subpages without prefix collisions", () => {
    expect(isActiveBottomNavRoute("/rooms", "/rooms")).toBe(true);
    expect(isActiveBottomNavRoute("/rooms/deluxe", "/rooms")).toBe(true);
    expect(isActiveBottomNavRoute("/rooms-old", "/rooms")).toBe(false);
    expect(isActiveBottomNavRoute("/menu/biryani", "/menu")).toBe(true);
    expect(isActiveBottomNavRoute("/menu-special", "/menu")).toBe(false);
  });

  it("identifies only /admin and /admin/* as admin routes", () => {
    expect(isAdminRoute("/admin")).toBe(true);
    expect(isAdminRoute("/admin/login")).toBe(true);
    expect(isAdminRoute("/admin/menu/123")).toBe(true);
    expect(isAdminRoute("/admin-portal")).toBe(false);
    expect(isAdminRoute("/rooms")).toBe(false);
  });
});
