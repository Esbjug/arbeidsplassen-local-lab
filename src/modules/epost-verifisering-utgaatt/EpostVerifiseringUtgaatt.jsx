import { BodyLong, Button, Heading, VStack } from "@navikt/ds-react";
import Image from "next/image";
import worriedFigure from "@/public/images/illustrations/WorriedFigure.svg";

export default function EpostVerifiseringUtgaatt() {
    return (
        <article className="container-small mt-16 mb-16">
            <VStack align="center">
                <Image src={worriedFigure} alt="" className="decorative-figure mb-8" />
                <Heading spacing size="large" level="1" className="text-center">
                    Lenken er dessverre utgått
                </Heading>
                <BodyLong className="mb-8 text-center">
                    Du kan sende en ny bekreftelse inne i samtykker og innstillinger.
                </BodyLong>
                <Button variant="primary" as="a" href="/min-side/innstillinger" role="link">
                    Gå til samtykker og innstillinger
                </Button>
            </VStack>
        </article>
    );
}
