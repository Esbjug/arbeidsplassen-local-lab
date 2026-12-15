/* eslint-disable react/prop-types */
import { MagnifyingGlassIcon } from "@navikt/aksel-icons";
import {
    Accordion,
    Alert,
    BodyLong,
    BodyShort,
    Button,
    Checkbox,
    CheckboxGroup,
    Chips,
    Heading,
    HStack,
    Link,
    Modal,
    Select,
    TextField,
    VStack,
} from "@navikt/ds-react";
import NextLink from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { filterCounts, filters, findDemoJobs, getDemoJob, readJobSearch, sortOptions } from "@/src/mock/job-search.mjs";
import styles from "./PrototypeJobSearch.module.css";

const searchPath = "/stillinger";
const summerFilter = "isSummerJob";

function SearchFilters({ search, onChange }) {
    return (
        <Accordion indent={false} data-color="neutral">
            {filters.map((filter) => {
                const { key, title, options } = filter;
                const counts = filterCounts(search, filter);
                return (
                    <Accordion.Item key={key} defaultOpen={key === "county" || Boolean(search[key]?.length)}>
                        <Accordion.Header>{title}</Accordion.Header>
                        <Accordion.Content>
                            <CheckboxGroup
                                legend={title}
                                hideLegend
                                value={search[key] ?? []}
                                onChange={(values) => onChange({ ...search, [key]: values })}
                            >
                                {options.map(([value, label]) => (
                                    <Checkbox key={value} value={value}>
                                        {label} ({counts[value]})
                                    </Checkbox>
                                ))}
                            </CheckboxGroup>
                        </Accordion.Content>
                    </Accordion.Item>
                );
            })}
        </Accordion>
    );
}

function removeFilters(search) {
    return readJobSearch(
        Object.fromEntries(Object.entries(search).filter(([key]) => !filters.some((f) => f.key === key))),
    );
}

export function PrototypeJobSearch({ search: initialSearch }) {
    const router = useRouter();
    const [search, setSearch] = useState(initialSearch);
    const [input, setInput] = useState(initialSearch.q ?? "");
    const [mobileFilters, setMobileFilters] = useState(null);
    const [failed, setFailed] = useState(false);
    const jobs = findDemoJobs(search);
    const positions = jobs.reduce((total, job) => total + job.positions, 0);
    const active = filters.flatMap(({ key, options }) =>
        options.filter(([value]) => search[key]?.includes(value)).map(([value, label]) => ({ key, value, label })),
    );

    useEffect(() => setSearch(initialSearch), [initialSearch]);
    useEffect(() => setInput(initialSearch.q ?? ""), [initialSearch.q]);

    async function updateSearch(next) {
        const query = readJobSearch(next);
        setSearch(query);
        setFailed(false);
        try {
            await router.push({ pathname: searchPath, query }, undefined, { scroll: false });
        } catch (error) {
            if (!error.cancelled) {
                setSearch(initialSearch);
                setFailed(true);
            }
        }
    }

    return (
        <>
            <section className={styles.hero} aria-labelledby="job-search-title">
                <VStack className={styles.container} gap="space-16">
                    <Heading id="job-search-title" level="1" size="large">
                        Søk etter jobber
                    </Heading>
                    <form
                        role="search"
                        className={styles.form}
                        onSubmit={(event) => {
                            event.preventDefault();
                            updateSearch({ ...search, q: input.trim() });
                        }}
                    >
                        <TextField
                            label="Søk etter jobb"
                            hideLabel
                            name="q"
                            placeholder="Søk på yrke, sted eller arbeidsgiver"
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                        />
                        <Button type="submit" icon={<MagnifyingGlassIcon aria-hidden />}>
                            Søk
                        </Button>
                    </form>
                    <HStack gap="space-12" align="center">
                        <Button
                            className={styles["mobile-trigger"]}
                            variant="secondary"
                            onClick={() => setMobileFilters(search)}
                            aria-haspopup="dialog"
                        >
                            Filtre{active.length > 0 ? ` (${active.length})` : ""}
                        </Button>
                        <Chips>
                            <Chips.Toggle
                                selected={Boolean(search[summerFilter]?.length)}
                                onClick={() =>
                                    updateSearch({
                                        ...search,
                                        [summerFilter]: search[summerFilter]?.length ? [] : ["true"],
                                    })
                                }
                            >
                                Sommerjobb
                            </Chips.Toggle>
                        </Chips>
                    </HStack>
                    {active.length > 0 && (
                        <HStack gap="space-8" align="center">
                            <Chips aria-label="Valgte filtre">
                                {active.map(({ key, value, label }) => (
                                    <Chips.Removable
                                        key={`${key}:${value}`}
                                        onClick={() =>
                                            updateSearch({
                                                ...search,
                                                [key]: search[key].filter((item) => item !== value),
                                            })
                                        }
                                    >
                                        {label}
                                    </Chips.Removable>
                                ))}
                            </Chips>
                            <Button variant="tertiary" size="small" onClick={() => updateSearch(removeFilters(search))}>
                                Fjern alle filtre
                            </Button>
                        </HStack>
                    )}
                    <BodyShort size="small">Lokal prototype med fiktive annonser</BodyShort>
                    {failed && <Alert variant="error">Søket kunne ikke oppdateres. Prøv igjen.</Alert>}
                </VStack>
            </section>

            <div className={styles["result-bar"]}>
                <div className={`${styles.container} ${styles.columns}`}>
                    <HStack className={styles.summary} justify="space-between" align="center" gap="space-12">
                        <div aria-live="polite">
                            <Heading level="2" size="small" id="job-search-results">
                                {jobs.length ? `${jobs.length} treff` : "Ingen treff"}
                            </Heading>
                            {positions > 0 && (
                                <BodyShort>
                                    {positions} {positions === 1 ? "stilling" : "stillinger"}
                                </BodyShort>
                            )}
                        </div>
                        <Select
                            label="Sorter etter"
                            hideLabel
                            size="small"
                            value={search.sort ?? "relevant"}
                            onChange={(event) => updateSearch({ ...search, sort: event.target.value })}
                        >
                            {sortOptions.map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </Select>
                    </HStack>
                </div>
            </div>
            <div className={`${styles.container} ${styles.columns} ${styles["results-body"]}`}>
                <aside className={styles["desktop-filters"]} aria-label="Filtre">
                    <SearchFilters search={search} onChange={(next) => updateSearch(next)} />
                </aside>
                <section aria-labelledby="job-search-results">
                    {jobs.length > 0 ? (
                        <VStack as="ul" gap="space-32" className={styles.list}>
                            {jobs.map((job) => (
                                <li key={job.id}>
                                    <VStack as="article" gap="space-8">
                                        <BodyShort size="small" textColor="subtle">
                                            {job.published}
                                        </BodyShort>
                                        <Heading level="3" size="small">
                                            <Link
                                                as={NextLink}
                                                href={{ pathname: `${searchPath}/stilling/${job.id}`, query: search }}
                                            >
                                                {job.title}
                                            </Link>
                                        </Heading>
                                        <VStack gap="space-4">
                                            <BodyShort>{job.employer}</BodyShort>
                                            <BodyShort>{job.place}</BodyShort>
                                        </VStack>
                                        <BodyShort size="small" weight="semibold">
                                            {job.deadline}
                                        </BodyShort>
                                    </VStack>
                                </li>
                            ))}
                        </VStack>
                    ) : (
                        <VStack gap="space-8">
                            <BodyLong>Ingen stillinger passer søket ditt.</BodyLong>
                            <BodyLong>Prøv et annet søkeord, eller fjern noen filtre.</BodyLong>
                            {active.length > 0 && (
                                <Button
                                    variant="secondary"
                                    className={styles.reset}
                                    onClick={() => updateSearch(removeFilters(search))}
                                >
                                    Fjern filtre
                                </Button>
                            )}
                        </VStack>
                    )}
                </section>
            </div>
            <Modal
                open={mobileFilters !== null}
                onClose={() => setMobileFilters(null)}
                header={{ heading: "Filtre" }}
                width="medium"
            >
                {mobileFilters && (
                    <>
                        <Modal.Body>
                            <SearchFilters search={mobileFilters} onChange={setMobileFilters} />
                        </Modal.Body>
                        <Modal.Footer>
                            <Button
                                onClick={() => {
                                    updateSearch(mobileFilters);
                                    setMobileFilters(null);
                                }}
                            >
                                Vis {findDemoJobs(mobileFilters).length} treff
                            </Button>
                            <Button variant="secondary" onClick={() => setMobileFilters(removeFilters(mobileFilters))}>
                                Fjern filtre
                            </Button>
                        </Modal.Footer>
                    </>
                )}
            </Modal>
        </>
    );
}

export function PrototypeJobDetail({ id, search }) {
    const job = getDemoJob(id);
    const facts = [
        ["Sted", job.place],
        ["Ansettelsesform", job.engagementType],
        ["Omfang", job.extent],
        ["Arbeidsspråk", job.language],
        ["Antall stillinger", job.positions],
    ];

    return (
        <VStack as="article" className={`${styles.container} ${styles.detail}`} gap="space-32">
            <Link as={NextLink} href={{ pathname: searchPath, query: search }}>
                Tilbake til stillingssøk
            </Link>
            <VStack gap="space-12">
                <Heading level="1" size="large">
                    {job.title}
                </Heading>
                <BodyShort weight="semibold">{job.employer}</BodyShort>
                <BodyShort>{job.place}</BodyShort>
            </VStack>
            <section className={styles.facts} aria-labelledby="job-facts">
                <Heading id="job-facts" level="2" size="small">
                    Om stillingen
                </Heading>
                <dl>
                    {facts.map(([label, value]) => (
                        <div key={label}>
                            <dt>
                                <BodyShort as="span" weight="semibold">
                                    {label}
                                </BodyShort>
                            </dt>
                            <dd>
                                <BodyShort as="span">{value}</BodyShort>
                            </dd>
                        </div>
                    ))}
                </dl>
            </section>
            <VStack gap="space-12">
                <Heading level="2" size="small">
                    Om jobben
                </Heading>
                <BodyLong>{job.description}</BodyLong>
            </VStack>
            <VStack gap="space-12">
                <Heading level="2" size="small">
                    Slik søker du
                </Heading>
                <BodyShort weight="semibold">{job.deadline}</BodyShort>
                <Alert variant="info">Dette er en fiktiv annonse. Du kan ikke sende inn en søknad.</Alert>
            </VStack>
        </VStack>
    );
}
