import { createContext, useState, useMemo, useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { getUserActionTakenValue } from "@/src/common/consent.mjs";
import { useRouter } from "next/router";
import { mockEnabled } from "@/src/mock/config.mjs";

const CookieBannerContext = createContext();

export function CookieBannerProvider({ children, initialState, initialScenario }) {
    const { isReady, query } = useRouter();
    let scenarioConsent;
    if (mockEnabled) {
        if (!isReady) scenarioConsent = initialScenario;
        else if (["banner", "accepted", "declined"].includes(query.consent)) scenarioConsent = query.consent;
    }
    const [showSavedBanner, setShowSavedBanner] = useState(() => {
        if (initialState !== undefined) {
            return initialState;
        }
        return !getUserActionTakenValue();
    });
    const [autoFocus, setAutoFocus] = useState(false);
    const [scenarioDismissed, setScenarioDismissed] = useState(false);
    const buttonRef = useRef(null);
    const mockConsent = scenarioDismissed ? undefined : scenarioConsent;
    const showCookieBanner = autoFocus || (mockConsent !== undefined ? mockConsent === "banner" : showSavedBanner);

    // Manually open banner, and enable autofocus
    const openCookieBanner = (buttonElement) => {
        buttonRef.current = buttonElement;
        setAutoFocus(true);
        setShowSavedBanner(true);
        setScenarioDismissed(true);
    };

    // Close banner and set focus back to button that opened it
    const closeCookieBanner = () => {
        if (buttonRef.current) {
            buttonRef.current.focus();
        }
        setShowSavedBanner(false);
        setScenarioDismissed(true);
    };

    useEffect(() => {
        setScenarioDismissed(false);
    }, [scenarioConsent]);

    useEffect(() => {
        const firstButton = document.getElementById("arb-cookie-banner-section")?.querySelector("button");
        if (showCookieBanner && autoFocus && firstButton) {
            firstButton.focus();
            setAutoFocus(false);
        }
    }, [showCookieBanner, autoFocus]);

    const contextValue = useMemo(
        () => ({
            showCookieBanner,
            openCookieBanner,
            closeCookieBanner,
            mockConsent,
        }),
        [showCookieBanner, mockConsent],
    );

    return <CookieBannerContext.Provider value={contextValue}>{children}</CookieBannerContext.Provider>;
}

CookieBannerProvider.propTypes = {
    children: PropTypes.oneOfType([PropTypes.arrayOf(PropTypes.node), PropTypes.node]).isRequired,
    initialState: PropTypes.bool,
    initialScenario: PropTypes.string,
};

export default CookieBannerContext;
