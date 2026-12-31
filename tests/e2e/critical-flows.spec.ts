import { expect, test } from "@playwright/test";

test.describe("Critical portal flows", () => {
  test("home page renders and theme switcher toggles color-scheme", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Good work\. In the open\./i })
    ).toBeVisible();

    // Theme toggle updates <meta name="color-scheme">
    await page.getByRole("button", { name: "Dark" }).first().click();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
      "content",
      "dark"
    );

    await page.getByRole("button", { name: "Light" }).first().click();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
      "content",
      "light"
    );
  });

  test("unauthenticated requests to protected routes redirect to /login", async ({
    page,
  }) => {
    for (const protectedRoute of [
      "/admin",
      "/admin/clients",
      "/admin/packages",
      "/portal",
      "/portal/deliverables",
      "/portal/chat",
    ]) {
      await page.goto(protectedRoute);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("login form validates empty and invalid submissions", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Sign in/i }).click();
    await expect(page.getByRole("alert")).toBeVisible();
  });
});
