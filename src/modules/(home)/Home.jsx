import { Bleed, BodyLong, Box, Button, Heading, HStack, Show } from "@navikt/ds-react";
import Image from "next/image";
import NextLink from "next/link";
import { mockEnabled } from "@/src/mock/config.mjs";
import figuresSideBySide from "@/public/images/illustrations/FiguresSideBySide.svg";
import InformationUkraine from "@/src/modules/(home)/InformationUkraine";
import SommerjobbPanel from "@/src/modules/(home)/SommerjobbPanel";
import { MagnifyingGlassIcon, ParasolBeachIcon } from "@navikt/aksel-icons";

export default function Home() {
    return (
        <div className="container-large mt-5 mb-24">
            <HStack gap="space-80" align="center" className="home-hero">
                <div className="flex-3">
                    <Heading size="xlarge" level="1" spacing className="jumbo-h1">
                        Alle ledige jobber, <br />
                        samlet på én plass
                    </Heading>
                    <BodyLong size="large" spacing>
                        Lete etter jobb skal være enkelt. Fra deltid til direktør, finn jobben som passer for deg.
                    </BodyLong>

                    <HStack gap="space-16" className="mb-16">
                        <Button
                            variant="primary"
                            as={mockEnabled ? NextLink : "a"}
                            href="/stillinger"
                            role="link"
                            icon={<MagnifyingGlassIcon aria-hidden="true" />}
                        >
                            Søk etter jobber
                        </Button>
                        <Button
                            variant="secondary"
                            as={mockEnabled ? NextLink : "a"}
                            href="/sommerjobb"
                            role="link"
                            icon={<ParasolBeachIcon aria-hidden="true" />}
                        >
                            Sommerjobben 2025
                        </Button>
                    </HStack>
                </div>

                <Show above="lg">
                    <Image src={figuresSideBySide} alt="" className="decorative-figure" />
                </Show>
            </HStack>

            <div className="mb-12">
                <SommerjobbPanel />
            </div>

            <div className="mb-12">
                <Bleed marginInline="full" className="overflow-x-hidden">
                    <Box className="home-ukraine-surface" padding={{ xs: "space-24", md: "space-16" }}>
                        <InformationUkraine />
                    </Box>
                </Bleed>
            </div>
        </div>
    );
}
