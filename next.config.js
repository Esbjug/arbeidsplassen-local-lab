/** @type {import('next').NextConfig} */

const ContentSecurityPolicy = `
  default-src 'self';
  img-src 'self' data:;
  script-src 'self' 'unsafe-eval' cdn.nav.no;
  worker-src 'self' blob:;
  style-src 'self' 'unsafe-inline' nav.no;
  font-src 'self' nav.no;
  frame-src 'self' video.qbrick.com;
  connect-src 'self' sentry.gc.nav.no umami.nav.no;
`;

const securityHeaders = [
    {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
    },
    {
        key: "Content-Security-Policy",
        value: ContentSecurityPolicy.replace(/\s{2,}/g, " ").trim(),
    },
];

const { i18n } = require("./next-i18next.config");

const nextConfig = {
    basePath: "/old",
    reactStrictMode: true,
    images: {
        minimumCacheTTL: 2678400, // 31 days
    },
    async headers() {
        return [
            {
                source: "/:path*",
                headers: securityHeaders,
            },
        ];
    },
    i18n: {
        ...i18n,
        localeDetection: false,
    },
};

module.exports = nextConfig;

const { withSentryConfig } = require("@sentry/nextjs");
const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

module.exports = (phase) => {
    if (phase === PHASE_DEVELOPMENT_SERVER) {
        const mock = process.env.MOCK_BACKEND === "true";
        const mockDistDir = process.env.MOCK_SEARCH_ORIGIN ? ".next-mock-full" : ".next-mock";
        return {
            ...nextConfig,
            ...(mock ? { distDir: process.env.MOCK_CAPTURE === "true" ? ".next-mock-capture" : mockDistDir } : {}),
            env: { NEXT_PUBLIC_MOCK_BACKEND: String(mock) },
            ...(mock && {
                async redirects() {
                    const { prototypePaths } = await import("./src/mock/screens.mjs");
                    const routes = prototypePaths.flatMap((path) => {
                        const localized = path.startsWith("/work-in-norway");
                        const destination = `/old${localized ? "/en" : ""}${path === "/" ? "" : path}`;
                        const defaultLocalePath = `/${i18n.defaultLocale}${path === "/" ? "" : path}`;
                        return [
                            {
                                source: defaultLocalePath,
                                destination,
                                basePath: false,
                                locale: false,
                                permanent: false,
                            },
                            ...(localized
                                ? [
                                      {
                                          source: `/old${defaultLocalePath}`,
                                          destination,
                                          basePath: false,
                                          locale: false,
                                          permanent: false,
                                      },
                                  ]
                                : []),
                        ];
                    });
                    return [
                        ...routes,
                        {
                            source: `/${i18n.defaultLocale}/images/:image*`,
                            destination: "/old/images/:image*",
                            basePath: false,
                            locale: false,
                            permanent: false,
                        },
                    ];
                },
                async headers() {
                    return [
                        {
                            source: "/:path*",
                            headers: [
                                {
                                    key: "Content-Security-Policy",
                                    value: "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; frame-src 'none'; worker-src 'self' blob:; form-action 'self'; base-uri 'self'",
                                },
                                { key: "Referrer-Policy", value: "no-referrer" },
                            ],
                        },
                    ];
                },
            }),
        };
    }

    return withSentryConfig(
        nextConfig,
        {
            silent: true,
            dryRun: process.env.SENTRY_DRY_RUN === "true",
            org: "nav",
            project: "arbeidsplassen",
            url: "https://sentry.gc.nav.no/",
        },
        {
            widenClientFileUpload: true,
            tunnelRoute: "/monitoring",
            hideSourceMaps: true,
        },
    );
};
