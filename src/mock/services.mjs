export const demoJobs = [
    {
        id: "bibliotek",
        uuid: "10000000-0000-4000-8000-000000000001",
        title: "Bibliotekmedarbeider",
        employer: "Eksempel bibliotek",
        place: "Bergen",
        language: "Norsk",
    },
    {
        id: "kafe",
        uuid: "10000000-0000-4000-8000-000000000002",
        title: "Sommerjobb på kafé",
        employer: "Eksempel kafé",
        place: "Tromsø",
        language: "Engelsk",
    },
    {
        id: "lager",
        uuid: "10000000-0000-4000-8000-000000000003",
        title: "Lagermedarbeider",
        employer: "Eksempel logistikk",
        place: "Oslo",
        language: "Norsk",
    },
];

export const demoServices = {
    "/stillinger": { title: "Ledige stillinger" },
    ...Object.fromEntries(demoJobs.map((job) => [`/stillinger/stilling/${job.id}`, { title: job.title, job }])),
    "/sommerjobb": {
        title: "Sommerjobb",
        links: [
            ["/stillinger?q=sommerjobb", "Finn sommerjobber"],
            ["/jobbsoker-sommerjobb", "Tips til deg som søker sommerjobb"],
        ],
    },
    "/cv": {
        title: "CV",
        links: [
            ["/min-side", "Se eksempel på Min side"],
            ["/slik-skriver-du-en-god-cv", "Slik skriver du en god CV"],
        ],
    },
    "/min-side": {
        title: "Min side",
        signIn: true,
        links: [
            ["/min-side/innstillinger", "Innstillinger"],
            ["/stillinger", "Finn ledige stillinger"],
        ],
    },
    "/min-side/innstillinger": {
        title: "Innstillinger",
        signIn: true,
        links: [["/min-side", "Tilbake til Min side"]],
    },
    "/stillingsregistrering": {
        title: "Min bedriftsside",
        company: true,
        signIn: true,
        links: [["/stillingsregistrering/stillingsannonser", "Stillingsannonser"]],
    },
    "/stillingsregistrering/stillingsannonser": {
        title: "Stillingsannonser",
        company: true,
        signIn: true,
        links: [
            ["/stillinger/stilling/kafe", "Se en eksempelannonse"],
            ["/skikkelig-bra-stillingsannonse", "Tips til å skrive stillingsannonser"],
        ],
    },
};

export function searchDemoJobs(query, language) {
    const term = typeof query === "string" ? query.trim().toLocaleLowerCase("nb") : "";
    return demoJobs.filter((job) => {
        const text = `${job.title} ${job.employer} ${job.place}`.toLocaleLowerCase("nb");
        return text.includes(term) && (typeof language !== "string" || !language || job.language === language);
    });
}
