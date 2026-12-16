import Layout from "@/src/common/components/layout/Layout";
import Head from "next/head";
import { BodyLong, Heading } from "@navikt/ds-react";
import Image from "next/image";
import confusedFigure from "@/public/images/illustrations/ConfusedFigure.svg";

export default function NotFoundPage() {
    return (
        <Layout>
            <Head>
                <title>Fant ikke siden - arbeidsplassen.no</title>
            </Head>
            <div className="container-small mt-12 mb-12 text-center">
                <Image src={confusedFigure} alt="" className="mb-8" />
                <Heading size="large" level="1" spacing>
                    Fant ikke siden
                </Heading>
                <BodyLong>
                    Nettsiden kan være slettet eller flyttet, eller det var en feil i lenken som førte deg hit.
                </BodyLong>
            </div>
        </Layout>
    );
}
