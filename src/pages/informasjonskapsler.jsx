import React from "react";
import { getMetadataTitle } from "@/src/modules/layout";
import Head from "next/head";
import Layout from "@/src/common/components/layout/Layout";
import { getConsentValues, getUserActionTakenValue } from "@/src/common/consent.mjs";
import PropTypes from "prop-types";
import Informasjonskapsler from "../modules/informasjonskapsler/Informasjonskapsler";

export const metadata = {
    title: getMetadataTitle("Informasjonskapsler på arbeidsplassen.no"),
};

export async function getServerSideProps({ req }) {
    const consentValues = getConsentValues(req.headers.cookie);
    const userActionTaken = getUserActionTakenValue(req.headers.cookie);

    return {
        props: { consentValues, userActionTaken },
    };
}

function Page({ consentValues, userActionTaken }) {
    return (
        <Layout>
            <Head>
                <title>{metadata.title}</title>
            </Head>
            <Informasjonskapsler consentValues={consentValues} userActionTaken={userActionTaken} />
        </Layout>
    );
}

Page.propTypes = {
    consentValues: PropTypes.shape({
        consent: PropTypes.shape({
            analytics: PropTypes.bool,
            surveys: PropTypes.bool,
        }),
    }),
    userActionTaken: PropTypes.bool,
};

export default Page;
