import { Alert, BodyLong, Button, Heading, Link, Stack } from "@navikt/ds-react";
import NextLink from "next/link";
import { useState } from "react";
import PropTypes from "prop-types";
import { saveConsent } from "@/src/common/consent.mjs";

export default function ConsentBanner({ onClose }) {
    const [error, setError] = useState(false);

    const choose = (acceptAll) => {
        try {
            saveConsent(acceptAll);
        } catch (err) {
            console.error("Kunne ikke lagre samtykke:", err);
            setError(true);
            return;
        }
        onClose();
    };

    return (
        <section id="arb-cookie-banner-section" aria-labelledby="cookie-banner-title" className="consent-banner">
            <div className="container-large">
                <Heading level="2" size="large" spacing id="cookie-banner-title">
                    Informasjonskapsler på arbeidsplassen.no
                </Heading>
                <BodyLong spacing>
                    Nødvendige informasjonskapsler sikrer at tjenesten fungerer. Valgfrie informasjonskapsler hjelper
                    oss å forbedre tjenesten med anonymisert statistikk.{" "}
                    <Link as={NextLink} href="/informasjonskapsler">
                        Mer om informasjonskapsler på arbeidsplassen.no
                    </Link>
                </BodyLong>
                {error && (
                    <Alert variant="error">Vi kunne ikke lagre valget ditt. Sjekk innstillingene i nettleseren.</Alert>
                )}
                <Stack gap="space-8" direction={{ xs: "column", sm: "row" }}>
                    <Button variant="secondary" onClick={() => choose(true)}>
                        Godta alle
                    </Button>
                    <Button variant="secondary" onClick={() => choose(false)}>
                        Bare nødvendige
                    </Button>
                </Stack>
            </div>
        </section>
    );
}

ConsentBanner.propTypes = { onClose: PropTypes.func.isRequired };
