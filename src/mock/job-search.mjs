import { demoJobs } from "./services.mjs";

const details = {
    bibliotek: {
        county: "VESTLAND",
        occupation: "Kultur og bibliotek",
        extent: "Heltid",
        engagementType: "Fast",
        remote: "På arbeidsplassen",
        experience: "Erfaring er en fordel",
        positions: 1,
        published: "Ny i dag",
        deadline: "Søk innen to uker",
        description:
            "Hjelp besøkende med å finne bøker, bruk av bibliotekets tjenester og aktiviteter for barn og voksne.",
    },
    kafe: {
        county: "TROMS",
        occupation: "Reiseliv og servering",
        extent: "Deltid",
        engagementType: "Sesong",
        remote: "På arbeidsplassen",
        experience: "Ingen krav til erfaring",
        positions: 2,
        published: "I går",
        deadline: "Søk innen én uke",
        description:
            "Ta imot gjester, lag enkel mat og drikke, og hold kaféen ryddig. Du får opplæring før første vakt.",
    },
    lager: {
        county: "OSLO",
        occupation: "Transport og lager",
        extent: "Heltid",
        engagementType: "Vikariat",
        remote: "På arbeidsplassen",
        experience: "Ingen krav til erfaring",
        positions: 3,
        published: "For tre dager siden",
        deadline: "Søk snarest",
        description:
            "Ta imot varer, plukk bestillinger og gjør forsendelser klare. Du jobber sammen med et lite lagerteam.",
    },
};

const jobs = demoJobs.map((job, index) => ({ ...job, ...details[job.id], day: index, deadlineOrder: 2 - index }));
const optionsFor = (key) => [...new Set(jobs.map((job) => job[key]))].map((value) => [value, value]);

export const filters = [
    {
        key: "county",
        title: "Sted",
        options: [
            ["OSLO", "Oslo"],
            ["TROMS", "Troms"],
            ["VESTLAND", "Vestland"],
        ],
    },
    { key: "occupation", title: "Yrke", options: optionsFor("occupation") },
    {
        key: "published",
        title: "Publisert",
        options: [
            ["today", "I dag"],
            ["week", "Siste uke"],
        ],
    },
    { key: "experience", title: "Arbeidserfaring", options: optionsFor("experience") },
    { key: "remote", title: "Hjemmekontor", options: [...optionsFor("remote"), ["Hybrid", "Hybrid"]] },
    { key: "workLanguage", title: "Arbeidsspråk", options: optionsFor("language") },
    { key: "extent", title: "Heltid/deltid", options: optionsFor("extent") },
    { key: "engagementType", title: "Ansettelsesform", options: optionsFor("engagementType") },
    { key: "isSummerJob", title: "Sesong", options: [["true", "Sommerjobb"]] },
];

export const sortOptions = [
    ["relevant", "Mest relevant"],
    ["published", "Nyeste først"],
    ["expires", "Søknadsfrist"],
];

export function readJobSearch(query) {
    const search = {};
    ["mock", "consent", "header", "capture", "q"].forEach((key) => {
        if (typeof query[key] === "string" && query[key]) search[key] = query[key];
    });
    if (sortOptions.some(([value]) => value === query.sort) && query.sort !== "relevant") search.sort = query.sort;
    filters.forEach(({ key, options }) => {
        const selected = [query[key]].flat().filter((value) => options.some(([option]) => option === value));
        if (selected.length) search[key] = [...new Set(selected)];
    });
    return search;
}

export function getDemoJob(id) {
    return jobs.find((job) => job.id === id);
}

function filterValue(job, key, value) {
    if (key === "published") return value === "week" || job.day === 0;
    if (key === "isSummerJob") return job.engagementType === "Sesong";
    return job[key === "workLanguage" ? "language" : key] === value;
}

export function findDemoJobs(search, except) {
    const terms = (search.q ?? "").trim().toLocaleLowerCase("nb").split(/\s+/);
    const matches = jobs.filter((job) => {
        const text = `${job.title} ${job.employer} ${job.place} ${job.occupation}`.toLocaleLowerCase("nb");
        return (
            terms.every((term) => text.includes(term)) &&
            filters.every(
                ({ key }) =>
                    key === except || !search[key]?.length || search[key].some((value) => filterValue(job, key, value)),
            )
        );
    });
    if (search.sort === "published") matches.sort((a, b) => a.day - b.day);
    if (search.sort === "expires") matches.sort((a, b) => a.deadlineOrder - b.deadlineOrder);
    return matches;
}

export function filterCounts(search, { key, options }) {
    const matches = findDemoJobs(search, key);
    return Object.fromEntries(
        options.map(([value]) => [value, matches.filter((job) => filterValue(job, key, value)).length]),
    );
}
