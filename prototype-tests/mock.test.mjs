import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { screens, screenUrl } from "../src/mock/screens.mjs";
import { searchDemoJobs } from "../src/mock/services.mjs";

process.env.NODE_ENV = "development";
process.env.MOCK_BACKEND = "true";
process.env.NEXT_PUBLIC_MOCK_BACKEND = "true";
const { default: handler } = await import("../src/mock/api.mjs");

function request(action, { method = "GET", mock, redirect, cookies = {} } = {}) {
    const result = { headers: {} };
    const response = {
        setHeader: (name, value) => {
            result.headers[name] = value;
        },
        status(code) {
            result.status = code;
            return this;
        },
        json(body) {
            result.body = body;
        },
        redirect(code, path) {
            result.status = code;
            result.location = path;
        },
        end() {},
    };
    handler({ method, query: { action, mock, redirect }, cookies }, response);
    return result;
}

test("mock endpoints require explicit server opt-in", () => {
    delete process.env.MOCK_BACKEND;
    try {
        assert.equal(request("status", { mock: "logged-in" }).status, 404);
    } finally {
        process.env.MOCK_BACKEND = "true";
    }
});

test("mock endpoints distinguish auth failure, logged-out, and expiring sessions", () => {
    assert.equal(request("status").status, 401);
    assert.equal(request("status", { mock: "auth-error" }).status, 500);
    assert.equal(request("status", { mock: "logged-in" }).status, 200);
    assert.equal(request("session", { mock: "session-expiring" }).body.session.ends_in_seconds, 300);
    assert.equal(request("session", { mock: "session-timing-out" }).body.session.timeout_in_seconds, 300);
    assert.equal(request("session", { mock: "session-expired" }).body.session.active, false);
});

test("refresh requires POST and resets a timing-out session", () => {
    const scenario = { mock: "session-timing-out" };
    assert.equal(request("refresh", scenario).status, 405);
    const refreshed = request("refresh", { ...scenario, method: "POST" });
    assert.equal(refreshed.body.session.timeout_in_seconds, 1800);
    assert.match(refreshed.headers["Set-Cookie"], /^prototype-auth=logged-in;/);
});

test("login and logout stay within the mock app", () => {
    assert.equal(request("login", { redirect: "/old/bedrift?mock=logged-out" }).location, "/old/bedrift");
    assert.equal(request("logout", { redirect: "/old/utlogget?timeout=true" }).location, "/old/utlogget?timeout=true");
    for (const redirect of ["//example.com", "/\\example.com", "/old/../other", "https://example.com", "/oldish"]) {
        assert.equal(request("login", { redirect }).location, "/old");
    }
});

test("the manifest covers every app page with stable, unique capture IDs", () => {
    const files = readdirSync(new URL("../src/pages/", import.meta.url), { recursive: true });
    const routes = files
        .filter((name) => name.endsWith(".jsx") && !/^_|^(404|prototype|\[\.\.\.prototype-service\])\.jsx$/.test(name))
        .map((name) => `/${name.replace(/\.jsx$/, "").replace(/(^|\/)(index|\[\[\.\.\.slug\]\])$/, "")}`);
    assert.deepEqual(
        screens
            .filter((screen) => !screen.query && !screen.status && !screen.simulated)
            .map((screen) => screen.path)
            .sort(),
        routes.sort(),
    );
    assert.equal(new Set(screens.map((screen) => screen.id)).size, screens.length);
    assert.ok(screens.every((screen) => screenUrl(screen, true).includes("capture=1")));
});

test("the job simulation filters its fixtures by text and language", () => {
    assert.deepEqual(
        searchDemoJobs("  KAFÉ ", "Engelsk").map(({ id }) => id),
        ["kafe"],
    );
    assert.deepEqual(searchDemoJobs("kafé", "Norsk"), []);
    assert.deepEqual(searchDemoJobs("ukjent"), []);
});
