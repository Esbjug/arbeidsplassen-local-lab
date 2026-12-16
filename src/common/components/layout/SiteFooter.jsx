import { BodyLong, Heading, Link } from "@navikt/ds-react";
import NextLink from "next/link";
import Image from "next/image";
import logoSmall from "@/public/images/arbeidsplassen-logo-small.png";
import { mockEnabled } from "@/src/mock/config.mjs";

const groups = [
    [
        "Om oss",
        [
            ["/kontakt", "Kontakt oss"],
            ["/personvern", "Personvern"],
            ["/informasjonskapsler", "Informasjonskapsler"],
            ["/tilgjengelighet", "Tilgjengelighet"],
            ["/om-arbeidsplassen", "Om arbeidsplassen.no"],
        ],
    ],
    [
        "For jobbsøkere",
        [
            ["/nyttige-artikler-for-jobbsokere", "Nyttige artikler for jobbsøkere"],
            ["/sporsmal-og-svar", "Spørsmål og svar"],
            ["/jobbe-i-utlandet", "Jobbe i utlandet (EURES)"],
            ["/en/work-in-norway", "Information for refugees from Ukraine", "en"],
        ],
    ],
    [
        "For bedrifter",
        [
            ["/vilkar-og-retningslinjer", "Vilkår og retningslinjer"],
            ["/arbeidsgivertjenester", "Hjelp til innlogging"],
            ["/overforing-av-stillingsannonser", "Overføre annonser med API"],
            ["/nyttige-artikler-for-bedrifter", "Nyttige artikler for bedrifter"],
        ],
    ],
];

export default function SiteFooter() {
    return (
        <footer className="site-footer" lang="nb">
            <div className="container-large site-footer-inner">
                <nav className="site-footer-links" aria-label="Snarveier">
                    {groups.map(([group, links]) => (
                        <section key={group}>
                            <Heading level="2" size="small" spacing>
                                {group}
                            </Heading>
                            <ul>
                                {links.map(([href, label, lang]) => (
                                    <li key={href}>
                                        <Link
                                            href={mockEnabled && lang === "en" ? "/work-in-norway" : href}
                                            {...(mockEnabled ? { as: NextLink, locale: lang ?? "no" } : {})}
                                            lang={lang}
                                        >
                                            {label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </nav>
                <div className="site-footer-signature">
                    <Image src={logoSmall} alt="" width={40} height={40} />
                    <BodyLong>Arbeidsplassen.no er en tjeneste fra Nav.</BodyLong>
                </div>
            </div>
        </footer>
    );
}
