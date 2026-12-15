import { useRouter } from "next/router";
import Link from "next/link";
import { authScenarios, isAuthScenario } from "./config.mjs";

export default function ScenarioPanel() {
    const { isReady, query } = useRouter();
    if (!isReady || query.capture === "1") return null;

    return (
        <details>
            <summary>Prototypeinnstillinger</summary>
            <p>
                <Link href="/prototype" locale="no" prefetch={false}>
                    Se alle sider og tilstander
                </Link>
            </p>
            <form method="get" action={typeof window === "undefined" ? "/old" : window.location.pathname}>
                <label htmlFor="prototype-auth">
                    Innlogging{" "}
                    <select id="prototype-auth" name="mock" defaultValue={isAuthScenario(query.mock) ? query.mock : ""}>
                        <option value="">Bruk gjeldende tilstand</option>
                        {Object.entries(authScenarios).map(([id, label]) => (
                            <option key={id} value={id}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>{" "}
                <label htmlFor="prototype-consent">
                    Samtykke{" "}
                    <select id="prototype-consent" name="consent" defaultValue={query.consent ?? ""}>
                        <option value="">Bruk lagret samtykke</option>
                        <option value="banner">Vis banner</option>
                        <option value="accepted">Godtatt valgfrie</option>
                        <option value="declined">Bare nødvendige</option>
                    </select>
                </label>{" "}
                <label htmlFor="prototype-header">
                    Toppmeny{" "}
                    <select id="prototype-header" name="header" defaultValue={query.header ?? ""}>
                        <option value="">Som på siden</option>
                        <option value="person">Jobbsøker</option>
                        <option value="company">Arbeidsgiver</option>
                    </select>
                </label>{" "}
                {query.timeout === "true" && <input type="hidden" name="timeout" value="true" />}
                <button type="submit">Vis tilstand</button>
            </form>
        </details>
    );
}
