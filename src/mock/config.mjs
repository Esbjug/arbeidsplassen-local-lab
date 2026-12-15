export const mockEnabled = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_MOCK_BACKEND === "true";

export const authScenarios = {
    "logged-out": "Utlogget",
    "logged-in": "Innlogget",
    "auth-error": "Feil ved innlogging",
    "session-expiring": "Påloggingen utløper snart",
    "session-timing-out": "Forbli innlogget?",
    "session-expired": "Utlogget på grunn av inaktivitet",
};

export const isAuthScenario = (value) =>
    typeof value === "string" && Object.prototype.hasOwnProperty.call(authScenarios, value);

export function authUrl(action, redirect) {
    const path = mockEnabled ? `/old/api/mock/${action}` : `/oauth2/${action}`;
    if (redirect === undefined) return path;
    return `${path}?${new URLSearchParams({ redirect })}`;
}

export function mockSessionUrl(action) {
    const url = authUrl(action);
    if (!mockEnabled) return url;

    const scenario = new URLSearchParams(window.location.search).get("mock");
    return isAuthScenario(scenario) ? `${url}?${new URLSearchParams({ mock: scenario })}` : url;
}
