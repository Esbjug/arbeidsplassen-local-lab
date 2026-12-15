import { isAuthScenario, mockEnabled } from "./config.mjs";

const COOKIE = "prototype-auth";
const ORIGIN = "http://127.0.0.1";

function emptyResponse(res, status) {
    res.status(status).end();
}

function redirectPath(value, fallback) {
    if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
        return fallback;
    }
    const url = new URL(value, ORIGIN);
    if (url.origin !== ORIGIN || (url.pathname !== "/old" && !url.pathname.startsWith("/old/"))) return fallback;

    url.searchParams.delete("mock");
    return `${url.pathname}${url.search}${url.hash}`;
}

function session(res, scenario) {
    if (scenario === "auth-error") return emptyResponse(res, 500);
    if (scenario === "logged-out") return emptyResponse(res, 401);

    res.status(200).json({
        session: {
            active: scenario !== "session-expired",
            ends_in_seconds: scenario === "session-expiring" ? 300 : 3600,
            timeout_in_seconds: scenario === "session-timing-out" ? 300 : 1800,
        },
        tokens: { expire_in_seconds: 1800 },
    });
    return undefined;
}

export default function handler(req, res) {
    if (!mockEnabled || process.env.MOCK_BACKEND !== "true") return emptyResponse(res, 404);
    res.setHeader("Cache-Control", "no-store");

    const { action, mock, redirect } = req.query;
    const stored = req.cookies[COOKIE];
    const defaultScenario = isAuthScenario(stored) ? stored : "logged-out";
    const scenario = isAuthScenario(mock) ? mock : defaultScenario;
    const methods = { status: "GET", session: "GET", refresh: "POST", login: "GET", logout: "GET" };
    if (!Object.prototype.hasOwnProperty.call(methods, action)) return emptyResponse(res, 404);
    if (req.method !== methods[action]) {
        res.setHeader("Allow", methods[action]);
        return emptyResponse(res, 405);
    }

    const setScenario = (value) => res.setHeader("Set-Cookie", `${COOKIE}=${value}; Path=/old; HttpOnly; SameSite=Lax`);

    if (action === "login" || action === "logout") {
        const login = action === "login";
        setScenario(login ? "logged-in" : "logged-out");
        res.redirect(303, redirectPath(redirect, login ? "/old" : "/old/utlogget"));
        return undefined;
    }

    if (action === "status") {
        if (scenario === "auth-error") return emptyResponse(res, 500);
        return emptyResponse(res, scenario === "logged-out" ? 401 : 200);
    }

    if (action === "refresh" && !["logged-out", "auth-error", "session-expired"].includes(scenario)) {
        setScenario("logged-in");
        return session(res, "logged-in");
    }
    return session(res, scenario);
}
