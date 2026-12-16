const cookieName = "arbeidsplassen-consent";
const maxAge = 90 * 24 * 60 * 60;

function readConsent(cookies = typeof document === "undefined" ? "" : document.cookie) {
    const cookie = (cookies ?? "")
        .split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${cookieName}=`));
    if (!cookie) return null;

    try {
        return JSON.parse(decodeURIComponent(cookie.slice(cookieName.length + 1)));
    } catch (error) {
        console.warn("Kunne ikke lese lagret samtykke:", error.name);
        return null;
    }
}

export function getUserActionTakenValue(cookies) {
    const consent = readConsent(cookies);
    return (consent?.state?.userActionTaken ?? consent?.userActionTaken) === true;
}

export function getConsentValues(cookies) {
    const saved = readConsent(cookies);
    const hasChoice = (saved?.state?.userActionTaken ?? saved?.userActionTaken) === true;
    return {
        analyticsConsent: hasChoice && saved?.consent?.analytics === true,
        surveysConsent: hasChoice && (saved?.consent?.skyraSurveys ?? saved?.consent?.surveys) === true,
    };
}

export function saveConsent(acceptAll) {
    const previous = readConsent();
    const updatedAt = new Date().toISOString();
    const createdAt = previous?.timestamp?.createdAt ?? previous?.meta?.createdAt ?? updatedAt;
    const value = {
        consent: { analytics: acceptAll, surveys: acceptAll },
        userActionTaken: true,
        meta: { createdAt, updatedAt, version: 1 },
    };
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${cookieName}=${encodeURIComponent(
        JSON.stringify(value),
    )}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
    if (!getUserActionTakenValue() || getConsentValues().analyticsConsent !== acceptAll) {
        throw new Error("Nettleseren lagret ikke samtykket.");
    }
}
