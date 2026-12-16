import { expect, test } from "@playwright/test";
import { screens, screenUrl, viewports } from "../src/mock/screens.mjs";

for (const screen of screens) {
    for (const viewport of viewports) {
        test(`${screen.id} ${viewport.width}`, async ({ page }, testInfo) => {
            await page.setViewportSize(viewport);
            const authResponse = page.waitForResponse((response) =>
                new URL(response.url()).pathname.endsWith("/api/mock/status"),
            );
            const response = await page.goto(screenUrl(screen, true));
            expect(response?.status()).toBe(screen.status ?? 200);
            await authResponse;
            await expect(page.getByRole("main")).toBeVisible();
            if (screen.locale) await expect(page.locator("html")).toHaveAttribute("lang", screen.locale);
            if (screen.query?.mock === "logged-in") {
                if (viewport.width === 390) await page.getByRole("button", { name: "Meny", exact: true }).click();
                await expect(page.getByRole("button", { name: "Logg ut", exact: true })).toBeVisible();
            }
            if (screen.query?.mock?.startsWith("session-")) {
                await expect(page.getByRole("alertdialog")).toBeVisible();
            }
            if (screen.id === "samtykke-valgfrie") {
                await expect(
                    page.getByText("Du har godtatt valgfrie informasjonskapsler", { exact: true }),
                ).toBeVisible();
            }
            if (screen.id === "samtykke-banner") {
                await expect(page.locator("#arb-cookie-banner-section")).toBeVisible();
            } else {
                await expect(page.locator("#arb-cookie-banner-section")).toBeHidden();
            }
            await page.evaluate(() => document.fonts.ready);
            await page.evaluate(async () => {
                const images = Array.from(document.images).filter((image) => image.getClientRects().length > 0);
                for (const image of images) image.loading = "eager";
                await Promise.all(images.map((image) => image.decode()));
            });
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
            await page.screenshot({
                path: testInfo.outputPath(`${screen.id}-${viewport.width}.png`),
                fullPage: true,
                animations: "disabled",
            });
        });
    }
}
