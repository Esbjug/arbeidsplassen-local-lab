import { demoServices } from "./services.mjs";

const routes = [
    "/",
    "/arbeidsgivertjenester",
    "/bedrift",
    "/enklere-a-skrive-gode-kvalifikasjoner",
    "/epost-verifisering-utgaatt",
    "/hvordan-fa-tilgang",
    "/informasjonskapsler",
    "/introduksjon-til-ny-side-for-annonser",
    "/jobbe-i-utlandet",
    "/jobbsoker-sommerjobb",
    "/jobbtreff",
    "/jobbtreff/bedrift",
    "/kontakt",
    "/lys-ut-sommerjobber",
    "/nye-filtre",
    "/nytt-sokefelt",
    "/nyttige-artikler-for-bedrifter",
    "/nyttige-artikler-for-jobbsokere",
    "/om-arbeidsplassen",
    "/overforing-av-stillingsannonser",
    "/personvern",
    "/personvern-arbeidsgiver",
    "/personvern-ikke-under-oppfolging",
    "/personvern-superrask-soknad",
    "/personvern-under-oppfolging",
    "/rekruttere-flyktninger",
    "/retningslinjer-stillingsannonser",
    "/skikkelig-bra-stillingsannonse",
    "/slik-bruker-du-det-nye-soket",
    "/slik-fungerer-superrask-soknad",
    "/slik-skriver-du-en-god-cv",
    "/sporsmal-og-svar",
    "/superrask-soknad-bedrift",
    "/superrask-soknad-person",
    "/thon-hotel-superrask",
    "/tilgang-som-arbeidsgiver",
    "/tilgangsstyring-i-store-virksomheter",
    "/tilgjengelighet",
    "/tips-til-jobbsoknaden",
    "/utlogget",
    "/velg-rolle",
    "/verifisert-e-post",
    "/vilkar",
    "/vilkar-api",
    "/vilkar-api-gammel",
    "/vilkar-og-retningslinjer",
    "/vilkar-stillingsannonser",
    "/vilkar-superrask-soknad",
    "/work-in-norway",
    "/work-in-norway/applying-for-job",
    "/work-in-norway/finding-a-job",
    "/work-in-norway/starting-a-new-job",
    "/work-in-norway/unemployed",
];

export const prototypePaths = [...routes, ...Object.keys(demoServices), "/prototype"];

export const screens = [
    ...routes.map((path) => ({
        id: path === "/" ? "forside" : path.slice(1).replaceAll("/", "--"),
        path,
        ...(path.startsWith("/work-in-norway") ? { locale: "en" } : {}),
    })),
    ...Object.entries(demoServices).map(([path, service]) => ({
        id: path.slice(1).replaceAll("/", "--"),
        path,
        simulated: true,
        ...(service.signIn ? { query: { mock: "logged-in" } } : {}),
    })),
    { id: "stillinger-ingen-treff", path: "/stillinger", simulated: true, query: { q: "ingen-treff" } },
    { id: "404", path: "/prototype-404", status: 404 },
    { id: "innlogget", path: "/", query: { mock: "logged-in" } },
    { id: "bedriftsheader-innlogget", path: "/bedrift", query: { mock: "logged-in" } },
    { id: "auth-feil", path: "/", query: { mock: "auth-error" } },
    { id: "sesjon-utloper", path: "/", query: { mock: "session-expiring" } },
    { id: "sesjon-inaktiv", path: "/", query: { mock: "session-timing-out" } },
    { id: "utlogget-timeout", path: "/utlogget", query: { timeout: "true" } },
    { id: "samtykke-banner", path: "/informasjonskapsler", query: { consent: "banner" } },
    { id: "samtykke-valgfrie", path: "/informasjonskapsler", query: { consent: "accepted" } },
];

export const viewports = [
    { width: 1440, height: 1000 },
    { width: 390, height: 844 },
];

export function screenHref({ path, query }, capture = false) {
    const params = new URLSearchParams({ mock: "logged-out", consent: "declined", ...query });
    if (capture) params.set("capture", "1");
    return `${path}?${params}`;
}

export function screenUrl(screen, capture = false) {
    const href = screenHref(screen, capture);
    return `/old${screen.locale ? `/${screen.locale}` : ""}${href.replace(/^\/\?/, "?")}`;
}
