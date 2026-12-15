import { demoJobs } from "../src/mock/services.mjs";

const locations = [
    { county: "VESTLAND", city: "Bergen", code: "46", municipalCode: "4601", postcode: "5003" },
    { county: "TROMS", city: "Tromsø", code: "55", municipalCode: "5501", postcode: "9008" },
    { county: "OSLO", city: "Oslo", code: "03", municipalCode: "0301", postcode: "0150" },
];
const noExperience = "ingen krav til arbeidserfaring";
const jobs = demoJobs.map((job, index) => ({
    ...job,
    ...locations[index],
    extent: index === 1 ? "Deltid" : "Heltid",
    engagementType: index === 1 ? "Sesong" : "Fast",
    summer: index === 1,
    xmas: index === 2,
    daysAgo: index === 2 ? 5 : index,
    under18: String(index !== 2),
    experience: index === 0 ? "Ikke oppgitt" : noExperience,
}));

const dayMs = 86_400_000;
const publishedRanges = [
    ["now/d", 0],
    ["now-3d", 3],
    ["now-7d", 7],
];

function hit(job) {
    const now = new Date();
    const deadline = new Date(now.getTime() + (28 - job.daysAgo) * dayMs);
    return {
        _id: job.uuid,
        _index: "prototype",
        _score: 1,
        _source: {
            id: job.uuid,
            uuid: job.uuid,
            title: job.title,
            businessName: job.employer,
            employer: { name: job.employer },
            source: "DIR",
            medium: "DIR",
            reference: job.uuid,
            published: new Date(now.getTime() - job.daysAgo * dayMs).toISOString(),
            updated: now.toISOString(),
            expires: deadline.toISOString(),
            status: "ACTIVE",
            occupationList: [],
            under18_facet: job.under18,
            locationList: [
                {
                    city: job.city,
                    address: "",
                    postalCode: job.postcode,
                    county: job.county,
                    municipal: job.city.toUpperCase(),
                    country: "NORGE",
                },
            ],
            properties: {
                employer: job.employer,
                jobtitle: job.title,
                adtext: "<p>Dette er en fiktiv stillingsannonse til bruk i den lokale prototypen.</p>",
                adtextFormat: "HTML",
                applicationdue: deadline.toISOString().slice(0, 10),
                extent: job.extent,
                engagementtype: job.engagementType,
                positioncount: "1",
                workLanguage: [job.language],
            },
            generatedSearchMetadata: {
                summerJobMetadata: { isSummerJob: job.summer, reason: "Fiktiv stillingsannonse" },
            },
        },
    };
}

function counts(items, field) {
    return Object.entries(
        items.reduce((result, item) => {
            const key = item[field];
            result[key] = (result[key] ?? 0) + 1;
            return result;
        }, Object.create(null)),
    ).map(([key, doc_count]) => ({ key, doc_count }));
}

const facet = (buckets) => ({ doc_count: buckets.reduce((sum, item) => sum + item.doc_count, 0), values: { buckets } });
const nested = (buckets) => ({ doc_count_error_upper_bound: 0, sum_other_doc_count: 0, buckets });
const normalize = (value) => value.toLocaleLowerCase("nb");
const includes = (values, value) => !values?.length || values.some((entry) => normalize(entry) === normalize(value));

export function searchJobs(params) {
    const period = publishedRanges.find(([key]) => key === params.published);
    const matches = jobs.filter((job) => {
        const text = normalize(`${job.title} ${job.employer} ${job.city}`);
        return (
            (params.q ?? []).every((term) => text.includes(normalize(term.trim()))) &&
            includes(params.workLanguage, job.language) &&
            includes(params.extent, job.extent) &&
            includes(params.engagementType, job.engagementType) &&
            includes(params.under18, job.under18) &&
            includes(params.experience, job.experience) &&
            includes(params.counties, job.county) &&
            includes(params.municipals, `${job.county}.${job.city}`) &&
            (!params.withinDrivingDistance || params.withinDrivingDistance.postcodes.includes(job.postcode)) &&
            (!params.isSummerJob || job.summer) &&
            (!period || job.daysAgo <= period[1]) &&
            !params.international &&
            (!params.isXmasJob || job.xmas) &&
            !params.hasSuperraskSoknad
        );
    });
    if (params.sort === "published") matches.sort((a, b) => a.daysAgo - b.daysAgo);
    if (params.sort === "expires") matches.sort((a, b) => b.daysAgo - a.daysAgo);
    const { from = 0, size = 25 } = params;
    const matchingCount = matches.length;
    const extents = counts(matches, "extent");
    const counties = counts(matches, "county").map((bucket) => ({
        ...bucket,
        municipals: nested(
            counts(
                matches.filter((job) => job.county === bucket.key),
                "city",
            ).map((municipal) => ({
                ...municipal,
                key: municipal.key.toUpperCase(),
                root_doc_count: { doc_count: municipal.doc_count },
            })),
        ),
        root_doc_count: { doc_count: bucket.doc_count },
    }));
    return {
        took: 0,
        timed_out: false,
        _shards: { total: 1, successful: 1, skipped: 0, failed: 0 },
        hits: {
            total: { value: matchingCount, relation: "eq" },
            max_score: matchingCount ? 1 : null,
            hits: matches.slice(from, from + size).map(hit),
        },
        aggregations: {
            positioncount: { doc_count: matchingCount, sum: { value: matchingCount } },
            workLanguage: facet(counts(matches, "language")),
            engagementType: facet(counts(matches, "engagementType")),
            under18: facet(counts(matches, "under18")),
            experience: facet(counts(matches, "experience")),
            extent: {
                doc_count: matchingCount,
                values: { buckets: Object.fromEntries(extents.map(({ key, doc_count }) => [key, { doc_count }])) },
            },
            summerJob: facet([
                { key: 1, key_as_string: "true", doc_count: matches.filter((job) => job.summer).length },
            ]),
            xmasJob: facet([{ key: 1, key_as_string: "true", doc_count: matches.filter((job) => job.xmas).length }]),
            published: {
                doc_count: matchingCount,
                range: {
                    buckets: publishedRanges.map(([key, days]) => {
                        const fromDate = new Date(Date.now() - days * dayMs);
                        return {
                            key,
                            from: fromDate.getTime(),
                            from_as_string: fromDate.toISOString(),
                            doc_count: matches.filter((job) => job.daysAgo <= days).length,
                        };
                    }),
                },
            },
            counties: {
                doc_count: matchingCount,
                nestedLocations: { doc_count: matchingCount, values: nested(counties) },
            },
        },
    };
}

export async function searchApi(req, res) {
    const { pathname } = new URL(req.url, "http://127.0.0.1");
    const send = (status, data) =>
        res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
    if (req.method === "POST" && pathname === "/api/ad/_search/v2") {
        const chunks = [];
        let length = 0;
        for await (const chunk of req) {
            length += chunk.length;
            if (length <= 128 * 1024) chunks.push(chunk);
        }
        if (length > 128 * 1024) return send(413, { error: "Prototype query is too large" });
        try {
            const { params } = JSON.parse(Buffer.concat(chunks).toString());
            return send(200, searchJobs(params));
        } catch (error) {
            console.error("Invalid prototype search request:", error.message);
            return send(400, { error: "Invalid prototype search query" });
        }
    }
    if (req.method === "GET") {
        if (pathname.startsWith("/api/ad/")) {
            const job = jobs.find(({ uuid }) => pathname === `/api/ad/${uuid}`);
            if (job) return send(200, hit(job));
        }
        if (pathname === "/geo/fylker") {
            return send(
                200,
                locations.map(({ code, county }) => ({
                    fylkesnummer: code,
                    navn: county,
                    korrigertNavn: county[0] + county.slice(1).toLowerCase(),
                })),
            );
        }
        if (pathname === "/geo/kommuner") {
            return send(
                200,
                locations.map(({ code, municipalCode, city }) => ({
                    fylkesnummer: code,
                    kommunenummer: municipalCode,
                    navn: city.toUpperCase(),
                    korrigertNavn: city,
                })),
            );
        }
        if (pathname === "/geo/postdata") {
            return send(
                200,
                locations.map(({ postcode, city }) => ({ postkode: postcode, by: city })),
            );
        }
        const location = locations.find(({ postcode }) => pathname === `/geo/innen-avstand/${postcode}`);
        if (location) {
            return send(200, {
                postnummer: [location.postcode],
                kommuner: [location.municipalCode],
                fylker: [location.code],
            });
        }
    }
    return send(404, { error: "Endpoint is not simulated in the local prototype" });
}
