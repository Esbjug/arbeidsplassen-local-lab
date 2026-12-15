import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useRouter } from "next/router";
import SessionStatusModal from "@/src/common/components/auth/SessionStatusModal";
import { authUrl, mockEnabled, mockSessionUrl } from "@/src/mock/config.mjs";

export const AuthenticationContext = React.createContext({});

export const AuthenticationStatus = {
    NOT_FETCHED: "NO_FETCHED",
    IS_FETCHING: "IS_FETCHING",
    NOT_AUTHENTICATED: "IS_NOT_AUTHENTICATED",
    IS_AUTHENTICATED: "IS_AUTHENTICATED",
    FAILURE: "FAILURE",
};

function AuthenticationProvider({ children }) {
    const [authenticationStatus, setAuthenticationStatus] = useState(AuthenticationStatus.NOT_FETCHED);
    const [hasBeenLoggedIn, setHasBeenLoggedIn] = useState(false);
    const router = useRouter();

    const logout = () => {
        window.location.href = mockEnabled ? authUrl("logout", "/old/utlogget") : "/oauth2/logout?redirect=/utlogget";
    };

    const timeoutLogout = () => {
        window.location.href = authUrl("logout", mockEnabled ? "/old/utlogget?timeout=true" : "/utlogget?timeout=true");
    };

    const login = () => {
        window.location.href = authUrl(
            "login",
            mockEnabled ? `${window.location.pathname}${window.location.search}` : window.location.href,
        );
    };

    const markAsLoggedOut = () => {
        setAuthenticationStatus(AuthenticationStatus.NOT_AUTHENTICATED);
    };

    const fetchIsAuthenticated = () => {
        setAuthenticationStatus(AuthenticationStatus.IS_FETCHING);

        fetch(mockEnabled ? mockSessionUrl("status") : "/old/api/isAuthenticated", {
            credentials: "include",
            cache: "no-store",
        })
            .then((response) => {
                if (response.status === 200) {
                    setAuthenticationStatus(AuthenticationStatus.IS_AUTHENTICATED);
                    setHasBeenLoggedIn(true);
                } else if (response.status === 401) {
                    setAuthenticationStatus(AuthenticationStatus.NOT_AUTHENTICATED);
                    if (hasBeenLoggedIn) {
                        setHasBeenLoggedIn(false);
                        timeoutLogout();
                    }
                } else {
                    setAuthenticationStatus(AuthenticationStatus.FAILURE);
                }
            })
            .catch(() => {
                setAuthenticationStatus(AuthenticationStatus.FAILURE);
            });
    };

    useEffect(() => {
        fetchIsAuthenticated();
    }, []);

    function chooseRole() {
        router.push("/velg-rolle");
    }

    return (
        // TODO: useMemo?
        // eslint-disable-next-line
        <AuthenticationContext.Provider value={{ authenticationStatus, chooseRole, logout }}>
            <SessionStatusModal
                markAsLoggedOut={markAsLoggedOut}
                setHasBeenLoggedIn={setHasBeenLoggedIn}
                login={login}
                logout={logout}
                timeoutLogout={timeoutLogout}
                hasBeenLoggedIn={hasBeenLoggedIn}
            />
            {children}
        </AuthenticationContext.Provider>
    );
}

AuthenticationProvider.propTypes = {
    children: PropTypes.oneOfType([PropTypes.arrayOf(PropTypes.node), PropTypes.node]).isRequired,
};

export default AuthenticationProvider;
