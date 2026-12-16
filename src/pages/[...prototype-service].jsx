import { Alert, Heading, Link, VStack } from "@navikt/ds-react";
import Head from "next/head";
import NextLink from "next/link";
import { useContext } from "react";
import Layout from "@/src/common/components/layout/Layout";
import { AuthenticationContext, AuthenticationStatus } from "@/src/common/contexts/AuthenticationProvider";
import { authUrl, mockEnabled } from "@/src/mock/config.mjs";
import { demoServices } from "@/src/mock/services.mjs";
import { readJobSearch } from "@/src/mock/job-search.mjs";
import { PrototypeJobDetail, PrototypeJobSearch } from "@/src/modules/prototype-job-search/PrototypeJobSearch";

export function getServerSideProps({ params, query }) {
    const path = `/${params["prototype-service"].join("/")}`;
    if (!mockEnabled || process.env.MOCK_BACKEND !== "true" || !Object.hasOwn(demoServices, path)) {
        return { notFound: true };
    }

    if (process.env.MOCK_SEARCH_ORIGIN && (path === "/stillinger" || path.startsWith("/stillinger/stilling/"))) {
        const searchPath = demoServices[path].job ? `/stillinger/stilling/${demoServices[path].job.uuid}` : path;
        const destination = new URL(searchPath, process.env.MOCK_SEARCH_ORIGIN);
        Object.entries(query).forEach(([key, values]) => {
            if (key !== "prototype-service") {
                [values].flat().forEach((value) => destination.searchParams.append(key, value));
            }
        });
        return { redirect: { destination: destination.href, permanent: false } };
    }

    return {
        props: {
            path,
            search: path.startsWith("/stillinger") ? readJobSearch(query) : {},
        },
    };
}

/* eslint-disable react/prop-types */
export default function PrototypeService({ path, search }) {
    const service = demoServices[path];
    const { authenticationStatus } = useContext(AuthenticationContext);
    const canView = !service.signIn || authenticationStatus === AuthenticationStatus.IS_AUTHENTICATED;
    return (
        <Layout variant={service.company ? "company" : "person"}>
            <Head>
                <title>{`${service.title} | Lokal prototype`}</title>
                <meta name="robots" content="noindex,nofollow" />
            </Head>
            {path === "/stillinger" && <PrototypeJobSearch search={search} />}
            {service.job && <PrototypeJobDetail id={service.job.id} search={search} />}
            {path !== "/stillinger" && !service.job && (
                <article className="container-small mt-5 mb-24">
                    <VStack gap="space-24">
                        <Heading level="1" size="xlarge">
                            {service.title}
                        </Heading>
                        <Alert variant="info">Lokal simulering med fiktive data. Ingenting sendes til Nav.</Alert>
                        {!canView && authenticationStatus === AuthenticationStatus.NOT_AUTHENTICATED && (
                            <Link href={authUrl("login", `/old${path}`)}>Logg inn med en testbruker</Link>
                        )}
                        {!canView && authenticationStatus === AuthenticationStatus.FAILURE && (
                            <Alert variant="error">Kunne ikke sjekke innloggingen.</Alert>
                        )}
                        {canView &&
                            service.links?.map(([href, label]) => (
                                <div key={href}>
                                    <Link as={NextLink} href={href} locale="no">
                                        {label}
                                    </Link>
                                </div>
                            ))}
                    </VStack>
                </article>
            )}
        </Layout>
    );
}
