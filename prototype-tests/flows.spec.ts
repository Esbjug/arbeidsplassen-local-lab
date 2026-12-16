import { expect, test } from "@playwright/test";

test("the mobile menu is keyboard operable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/old?mock=logged-out&consent=declined");
    const menu = page.getByRole("navigation", { name: "Hovedmeny" });
    const button = page.getByRole("button", { name: "Meny", exact: true });
    await expect(menu).toBeHidden();
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(menu.getByRole("button", { name: "Logg inn", exact: true })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menu.getByRole("link", { name: "Ledige stillinger" })).toBeFocused();
});

test("a visitor can log in as an employer and log out without Wonderwall", async ({ page }) => {
    await page.goto("/old?mock=logged-out&consent=declined");
    await page.getByRole("button", { name: "Logg inn", exact: true }).click();
    await page.getByRole("link", { name: /Jeg er arbeidsgiver/ }).click();
    await expect(page).toHaveURL(/\/old\/stillingsregistrering$/);
    await expect(page.getByRole("heading", { name: "Min bedriftsside" })).toBeVisible();
    await page.getByRole("button", { name: "Logg ut", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Du er nå logget ut" })).toBeVisible();
});

test("local navigation reaches real source pages and simulated services", async ({ page }) => {
    await page.goto("/old/prototype");
    const navigations: string[] = [];
    page.on("request", (request) => {
        if (request.isNavigationRequest()) navigations.push(request.url());
    });
    await page.getByRole("link", { name: "/", exact: true }).click();
    await page.getByRole("link", { name: "For bedrifter", exact: true }).click();
    await expect(page).toHaveURL(/\/old\/bedrift$/);
    await page.getByRole("link", { name: "Kontakt oss" }).click();
    await expect(page).toHaveURL(/\/old\/kontakt$/);
    expect(navigations).toEqual([]);
    await page.getByRole("link", { name: "Ledige stillinger" }).click();
    await page.getByRole("textbox", { name: "Søk etter jobb" }).fill("kafé");
    await page.getByRole("button", { name: "Søk", exact: true }).click();
    await page.getByRole("link", { name: "Sommerjobb på kafé" }).click();
    await expect(page.getByRole("heading", { name: "Sommerjobb på kafé" })).toBeVisible();
    await page.getByRole("link", { name: "Tilbake til stillingssøk" }).click();
    await expect(page.getByRole("textbox", { name: "Søk etter jobb" })).toHaveValue("kafé");
    expect(navigations).toEqual([]);
    expect((await page.goto("/stillinger?q=kafé"))?.status()).toBe(200);
    await expect(page).toHaveURL(/\/old\/stillinger\?q=/);
    expect((await page.goto("/old/work-in-norway"))?.status()).toBe(200);
    await expect(page).toHaveURL(/\/old\/en\/work-in-norway$/);
    expect((await page.goto("/old/finnes-ikke"))?.status()).toBe(404);
});

test("desktop search filters combine, survive reload, and can be cleared", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/old/stillinger");
    const filters = page.getByRole("complementary", { name: "Filtre" });
    await expect(page.getByRole("heading", { name: "3 treff" })).toBeVisible();
    await filters.getByRole("checkbox", { name: "Troms (1)", exact: true }).check();
    await expect(page).toHaveURL(/county=TROMS/);
    await filters.getByRole("button", { name: "Arbeidsspråk", exact: true }).click();
    await filters.getByRole("checkbox", { name: "Norsk (0)", exact: true }).check();
    await expect(page.getByRole("heading", { name: "Ingen treff" })).toBeVisible();
    await expect(page).toHaveURL(/workLanguage=Norsk/);
    await page.reload();
    await expect(filters.getByRole("checkbox", { name: "Norsk (0)", exact: true })).toBeChecked();
    await page.getByRole("button", { name: "Fjern alle filtre" }).click();
    await expect(page.getByRole("heading", { name: "3 treff" })).toBeVisible();
    await page.getByLabel("Sorter etter").selectOption("expires");
    await expect(page.getByRole("heading", { level: 3 }).first()).toHaveText("Lagermedarbeider");
});

test("mobile search stages filters until applied and restores focus on close", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/old/stillinger");
    const trigger = page.getByRole("button", { name: "Filtre", exact: true });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Filtre" });
    await dialog.getByRole("checkbox", { name: "Oslo (1)", exact: true }).check();
    await expect(page).not.toHaveURL(/county=/);
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(dialog.getByRole("checkbox", { name: "Oslo (1)", exact: true })).not.toBeChecked();
    await dialog.getByRole("checkbox", { name: "Oslo (1)", exact: true }).check();
    await dialog.getByRole("button", { name: "Vis 1 treff" }).click();
    await expect(page.getByRole("heading", { name: "1 treff" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Lagermedarbeider" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Bibliotekmedarbeider" })).toHaveCount(0);
});

test("mock pages do not load external resources", async ({ page }) => {
    const externalRequests: string[] = [];
    await page.route(/https?:\/\//, (route) => {
        const url = new URL(route.request().url());
        if (url.hostname === "127.0.0.1") return route.continue();
        externalRequests.push(url.origin);
        return route.abort();
    });
    await page.goto("/old/tips-til-jobbsoknaden?mock=logged-out&consent=accepted");
    await expect(page.getByText("Videoen vises ikke i den lokale prototypen.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Logg inn", exact: true })).toBeVisible();
    await page.goto("/old/stillinger?mock=logged-out&consent=accepted");
    await page.getByRole("link", { name: "Bibliotekmedarbeider" }).click();
    await expect(page.getByRole("heading", { name: "Bibliotekmedarbeider" })).toBeVisible();
    expect(externalRequests).toEqual([]);
});

test("a visitor can renew the simulated session", async ({ page }) => {
    await page.goto("/old?mock=session-timing-out&consent=declined");
    const warning = page.getByRole("alertdialog", { name: "Forbli innlogget?" });
    await warning.getByRole("button", { name: "Fortsett å være innlogget" }).click();
    await expect(warning).toBeHidden();
    await expect(page.getByRole("button", { name: "Logg ut", exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Logg ut", exact: true })).toBeVisible();
    await expect(warning).toBeHidden();
});

test("an expired session shows the timeout notice", async ({ page }) => {
    await page.goto("/old?mock=session-expired");
    await expect(page).toHaveURL(/\/old\/utlogget\?timeout=true$/);
    await expect(page.getByText(/Av sikkerhetsgrunner har du blitt automatisk logget ut/)).toBeVisible();
});

test("the consent choice persists and the opening button regains focus", async ({ page }) => {
    await page.goto("/old/informasjonskapsler");
    await page.getByRole("button", { name: "Bare nødvendige", exact: true }).click();
    const change = page.getByRole("button", { name: "Endre samtykket ditt" });
    await change.click();
    await expect(page.getByRole("button", { name: "Godta alle", exact: true })).toBeFocused();
    await page.getByRole("button", { name: "Godta alle", exact: true }).click();
    await expect(change).toBeFocused();
    await page.reload();
    await expect(page.getByText("Du har godtatt valgfrie informasjonskapsler", { exact: true })).toBeVisible();
    await expect(page.locator("#arb-cookie-banner-section")).toBeHidden();
});
