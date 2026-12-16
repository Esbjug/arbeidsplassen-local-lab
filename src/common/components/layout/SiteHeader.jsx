import { Button, Link } from "@navikt/ds-react";
import Image from "next/image";
import NextLink from "next/link";
import PropTypes from "prop-types";
import { useState } from "react";
import logo from "@/public/images/arbeidsplassen-logo.png";
import logoSmall from "@/public/images/arbeidsplassen-logo-small.png";
import { mockEnabled } from "@/src/mock/config.mjs";

const audiences = {
    person: [
        ["/stillinger", "Ledige stillinger"],
        ["/sommerjobb", "Sommerjobb"],
        ["/cv?v1", "CV"],
        ["/bedrift", "For bedrifter"],
    ],
    company: [
        ["/stillingsregistrering/stillingsannonser", "Stillingsannonser"],
        ["/", "For jobbsøkere"],
    ],
};

const navigationProps = mockEnabled ? { as: NextLink, locale: "no" } : {};

export default function SiteHeader({ variant, onLogin, onLogout, authenticationStatus }) {
    const company = variant === "company";
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <header className="site-header" lang="no">
            <div className="container-large site-header-content">
                <Link href="/" className="site-header-logo" aria-label="Arbeidsplassen – forsiden" {...navigationProps}>
                    <Image src={logo} alt="" className="site-header-logo-wide" width={216} height={48} priority />
                    <Image src={logoSmall} alt="" className="site-header-logo-small" width={48} height={48} />
                </Link>
                <Button
                    className="site-menu-toggle"
                    variant="secondary"
                    aria-expanded={menuOpen}
                    aria-controls="site-menu"
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    {menuOpen ? "Lukk meny" : "Meny"}
                </Button>
                <nav id="site-menu" className="site-menu" aria-label="Hovedmeny" data-open={menuOpen}>
                    <ul className="site-header-links">
                        {audiences[variant].map(([href, label]) => (
                            <li key={href}>
                                <Link href={href} {...navigationProps} onClick={() => setMenuOpen(false)}>
                                    {label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <div className="site-header-actions">
                        {authenticationStatus === "is-authenticated" && (
                            <>
                                <Button
                                    variant="tertiary"
                                    as="a"
                                    {...navigationProps}
                                    href={company ? "/stillingsregistrering" : "/min-side"}
                                >
                                    {company ? "Min bedriftsside" : "Min side"}
                                </Button>
                                <Button variant="secondary" onClick={onLogout}>
                                    Logg ut
                                </Button>
                            </>
                        )}
                        {authenticationStatus === "not-authenticated" && (
                            <Button variant="secondary" onClick={onLogin}>
                                Logg inn
                            </Button>
                        )}
                    </div>
                </nav>
            </div>
        </header>
    );
}

SiteHeader.propTypes = {
    variant: PropTypes.oneOf(["person", "company"]).isRequired,
    onLogin: PropTypes.func.isRequired,
    onLogout: PropTypes.func.isRequired,
    authenticationStatus: PropTypes.string.isRequired,
};
