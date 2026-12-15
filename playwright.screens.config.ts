import { defineConfig } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
    testDir: "./prototype-tests",
    testMatch: ["screens.spec.ts", "flows.spec.ts"],
    workers: 1,
    outputDir: "test-results/prototype",
    timeout: 60_000,
    use: { baseURL: origin, browserName: "chromium", channel: process.env.PLAYWRIGHT_CHANNEL },
    webServer: {
        command: `npm run dev:mock -- --port ${port}`,
        env: { MOCK_CAPTURE: "true" },
        url: `${origin}/old/prototype`,
        reuseExistingServer: false,
        timeout: 120_000,
    },
});
