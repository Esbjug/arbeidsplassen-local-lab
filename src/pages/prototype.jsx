import Head from "next/head";
import Link from "next/link";
import { mockEnabled } from "@/src/mock/config.mjs";
import { screenHref, screens, screenUrl } from "@/src/mock/screens.mjs";

export function getServerSideProps() {
    if (!mockEnabled || process.env.MOCK_BACKEND !== "true") return { notFound: true };
    return { props: {} };
}

export default function Prototype() {
    return (
        <main className="container-medium mt-5 mb-24">
            <Head>
                <title>Prototypeoversikt</title>
                <meta name="robots" content="noindex,nofollow" />
            </Head>
            <h1>Prototypeoversikt</h1>
            <p>
                Åpne en side eller en tilstand. Sider merket «simulert» erstatter tjenester som ikke ligger i denne
                kildekoden.
            </p>
            <ul>
                {screens.map((screen) => {
                    let label = screen.path;
                    if (screen.query && !screen.simulated) label = screen.id;
                    if (screen.status) label = "404 (testside)";
                    return (
                        <li key={screen.id}>
                            {screen.status || screen.query?.mock ? (
                                <a href={screenUrl(screen)}>{label}</a>
                            ) : (
                                <Link href={screenHref(screen)} locale={screen.locale ?? "no"} prefetch={false}>
                                    {label}
                                </Link>
                            )}
                            {screen.simulated && " (simulert)"}
                            {screen.id === "stillinger-ingen-treff" && ", ingen treff"}
                        </li>
                    );
                })}
            </ul>
        </main>
    );
}
