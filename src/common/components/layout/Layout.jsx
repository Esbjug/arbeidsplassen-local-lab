/* eslint-disable react/prop-types */
import { Link } from "@navikt/ds-react";
import { useContext } from "react";
import { AuthenticationContext, AuthenticationStatus } from "@/src/common/contexts/AuthenticationProvider";
import CookieBannerContext from "@/src/common/contexts/CookieBannerContext";
import { useRouter } from "next/router";
import { mockEnabled } from "@/src/mock/config.mjs";
import ConsentBanner from "./ConsentBanner";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

const COMPANY_PATHS = [
    "/arbeidsgivertjenester",
    "/bedrift",
    "/enklere-a-skrive-gode-kvalifikasjoner",
    "/hvordan-fa-tilgang",
    "/introduksjon-til-ny-side-for-annonser",
    "/nyttige-artikler-for-bedrifter",
    "/overforing-av-stillingsannonser",
    "/personvern-arbeidsgiver",
    "/rekruttere-flyktninger",
    "/retningslinjer-stillingsannonser",
    "/skikkelig-bra-stillingsannonse",
    "/slik-fungerer-superrask-soknad",
    "/lys-ut-sommerjobber",
    "/superrask-soknad-bedrift",
    "/thon-hotel-superrask",
    "/tilgang-som-arbeidsgiver",
    "/tilgangsstyring-i-store-virksomheter",
    "/vilkar",
    "/vilkar-api",
    "/vilkar-og-retningslinjer",
    "/vilkar-stillingsannonser",
    "/vilkar-superrask-soknad",
];

export default function Layout({ children, variant }) {
    const { authenticationStatus, chooseRole, logout } = useContext(AuthenticationContext);
    const { pathname, query, isReady } = useRouter();
    const { closeCookieBanner, showCookieBanner } = useContext(CookieBannerContext);

    let authStatus = "unknown";
    if (authenticationStatus === AuthenticationStatus.IS_AUTHENTICATED) {
        authStatus = "is-authenticated";
    } else if (authenticationStatus === AuthenticationStatus.NOT_AUTHENTICATED) {
        authStatus = "not-authenticated";
    }

    let headerVariant = variant ?? (COMPANY_PATHS.includes(pathname) ? "company" : "person");
    if (mockEnabled && isReady && (query.header === "person" || query.header === "company")) {
        headerVariant = query.header;
    }
    return (
        <div className="site-layout">
            <Link href="#main-content" className="site-skip-link">
                Hopp til hovedinnhold
            </Link>
            {showCookieBanner && <ConsentBanner onClose={closeCookieBanner} />}

            <SiteHeader
                variant={headerVariant}
                onLogin={chooseRole}
                onLogout={logout}
                authenticationStatus={authStatus}
            />
            <main id="main-content" tabIndex={-1}>
                {children}
            </main>
            <SiteFooter />
        </div>
    );
}
