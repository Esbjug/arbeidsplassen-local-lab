/* eslint-disable react/prop-types */
import "@navikt/ds-css";
import "../common/styles/index.css";
import AuthenticationProvider from "@/src/common/contexts/AuthenticationProvider";
import { CookieBannerProvider } from "@/src/common/contexts/CookieBannerContext";
import { useEffect } from "react";
import { appWithTranslation } from "next-i18next";
import setSentryUserProperties from "@/src/common/analysis/sentry";
import interLocalFont from "next/font/local";
import Axe from "@/src/common/analysis/Axe";
import Umami from "@/src/common/analysis/Umami";
import FastApiTracker from "@/src/common/analysis/FastApiTracker";
import { getUserActionTakenValue } from "@/src/common/consent.mjs";
import { mockEnabled } from "@/src/mock/config.mjs";
import ScenarioPanel from "@/src/mock/ScenarioPanel";

const myFont = interLocalFont({
    variable: "--font-inter",
    src: "../../public/fonts/InterVariable.ttf",
    weight: "100 900",
    subsets: ["latin"],
    display: "swap",
});

function TrackedApp({ children }) {
    useEffect(() => {
        if (!mockEnabled) setSentryUserProperties();
    }, []);

    return children;
}

function App({ Component, pageProps }) {
    return (
        <div className={`${myFont.className} height-100`}>
            <Axe />
            {mockEnabled && <ScenarioPanel />}
            <CookieBannerProvider
                initialState={pageProps.showCookieBanner}
                initialScenario={pageProps.initialConsentScenario}
            >
                <AuthenticationProvider>
                    <TrackedApp>
                        <Component {...pageProps} />
                    </TrackedApp>
                </AuthenticationProvider>
                {!mockEnabled && <Umami />}
                {!mockEnabled && <FastApiTracker />}
            </CookieBannerProvider>
        </div>
    );
}

App.getInitialProps = async ({ Component, ctx }) => {
    let pageProps = {};

    if (Component.getInitialProps) {
        pageProps = await Component.getInitialProps(ctx);
    }

    if (ctx.req) {
        const consent = ctx.query?.consent;
        pageProps.showCookieBanner = !getUserActionTakenValue(ctx.req.headers?.cookie);
        if (mockEnabled && ["banner", "accepted", "declined"].includes(consent)) {
            pageProps.initialConsentScenario = consent;
        }
    }

    return { pageProps };
};

export default appWithTranslation(App);
