import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { screens, screenUrl, viewports } from "../src/mock/screens.mjs";
import { demoJobs } from "../src/mock/services.mjs";

const [originArgument, mode] = process.argv.slice(2);
if (mode !== undefined && mode !== "--full") throw new Error("Expected --full or no capture mode.");
const full = mode === "--full";
const origin = new URL(originArgument ?? `http://127.0.0.1:${full ? 3104 : 3103}`).origin;
if (!/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin)) {
    throw new Error("Figma exports must come from the local mock runtime.");
}
const output = full ? "test-results/figma-export-full" : "test-results/figma-export";
const omitted = new Set(["forside", "stillinger", "stillinger-ingen-treff", "404"]);
const fullScreens = [
    { id: "Forside", path: "/" },
    { id: "Ung", path: "/ung" },
    { id: "Ung - enklere vei til jobb", path: "/ung/enklere-vei-til-jobb" },
    { id: "Stillingssøk", path: "/stillinger" },
    { id: "Stillingssøk - julejobber", path: "/stillinger?isXmasJob=true&v=6" },
    { id: "Stillingssøk - ingen treff", path: "/stillinger?q=ingen-treff&v=6" },
    { id: "Stillingsannonse", path: `/stillinger/stilling/${demoJobs[2].uuid}` },
];
const cases = (full ? fullScreens : screens.filter(({ id }) => !omitted.has(id))).flatMap((screen) =>
    viewports.map((v) => ({ screen, v })),
);
const batchSize = 18;
const permittedImage = /^image\/(?:png|jpeg|gif|webp|svg\+xml)(?:;|$)/;
const assets = new Map();

async function inlineImage(url) {
    if (!full && url.pathname.startsWith("/images/")) url.pathname = `/old${url.pathname}`;
    if (
        url.origin !== origin ||
        (full ? !/^\/(?:_next\/static\/media|images)\//.test(url.pathname) : !url.pathname.startsWith("/old/"))
    ) {
        throw new Error(`Not a local prototype asset: ${url.pathname}`);
    }
    if (!assets.has(url.href)) {
        const response = await fetch(url, { redirect: "error" });
        const mime = response.headers.get("content-type");
        if (!response.ok || !permittedImage.test(mime)) throw new Error(`Cannot export ${url.pathname}`);
        const data = Buffer.from(await response.arrayBuffer());
        assets.set(url.href, `data:${mime.split(";")[0]};base64,${data.toString("base64")}`);
    }
    return assets.get(url.href);
}

const css = `body { margin: 0; } .capture-screen { position: relative; overflow: hidden; box-sizing: border-box; }`;
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
const page = await browser.newPage({ reducedMotion: "reduce" });
await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
);
try {
    await mkdir(output, { recursive: true });
    const exportIndex = [];
    for (let start = 0; start < cases.length; start += batchSize) {
        const sections = [];
        const batch = cases.slice(start, start + batchSize);
        for (const { screen, v } of batch) {
            await page.context().clearCookies();
            await page.setViewportSize(v);
            const authPath = full ? "/api/auth/status" : "/old/api/mock/status";
            const [status, response] = await Promise.all([
                page.waitForResponse((response) => response.url().startsWith(`${origin}${authPath}`)),
                page.goto(new URL(full ? screen.path : screenUrl(screen, true), origin).href),
            ]);
            if (response?.status() !== (screen.status ?? 200)) throw new Error(`Unexpected status for ${screen.id}`);
            const authState = screen.query?.mock ?? "logged-out";
            const authStatus = authState === "auth-error" ? 500 : authState === "logged-out" ? 401 : 200;
            const isMock = full
                ? status.ok() && (await status.json()).isAuthenticated === false
                : status.status() === authStatus;
            if (!isMock || new URL(page.url()).origin !== origin) {
                throw new Error(`Not the requested local mock state: ${screen.id}`);
            }
            await page.locator("main").waitFor();
            if (full && v.width === 1440) await page.getByRole("button", { name: "Logg inn", exact: true }).waitFor();
            if (full) {
                const necessaryCookies = page.getByRole("button", { name: "Kun nødvendige", exact: true });
                if (await necessaryCookies.isVisible()) await necessaryCookies.click();
            }
            if (screen.query?.mock?.startsWith("session-")) await page.getByRole("alertdialog").waitFor();
            if (screen.query?.mock === "logged-in" && v.width === 390) {
                await page.getByRole("button", { name: "Meny", exact: true }).click();
            }
            await page.evaluate(() => document.fonts.ready);
            await page.evaluate(async () => {
                const images = Array.from(document.images).filter((image) => image.getClientRects().length > 0);
                for (const image of images) image.loading = "eager";
                await Promise.all(images.map((image) => image.decode()));
            });
            const { html, images } = await page.evaluate(
                ({ id, width }) => {
                    const properties = `
                    display box-sizing position inset-block-start inset-inline-start inset-inline-end z-index transform
                    width height min-width min-height max-width max-height
                    margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left
                    flex-direction flex-wrap flex-grow flex-shrink flex-basis justify-content align-items align-self
                    grid-template-columns grid-template-rows grid-template-areas grid-column grid-row row-gap column-gap
                    background-color border-top border-right border-bottom border-left border-radius box-shadow opacity
                    color font-size font-weight font-style line-height letter-spacing text-align text-decoration
                    text-transform white-space overflow-wrap overflow object-fit object-position vertical-align
                    list-style-type list-style-position
                `
                        .trim()
                        .split(/\s+/);
                    const tags = new Set(
                        "a article aside b blockquote br button dd div dl dt em fieldset figure figcaption footer form h1 h2 h3 h4 h5 h6 header hr img input label legend li main nav ol option p section select small span strong summary table tbody td th thead tr ul".split(
                            " ",
                        ),
                    );
                    const vectorTags = new Set(
                        "svg g path circle ellipse line rect polyline polygon title defs clipPath mask linearGradient radialGradient stop use".split(
                            " ",
                        ),
                    );
                    const vectorAttrs = new Set(
                        "id href xlink:href viewBox d fill stroke stroke-width stroke-linecap stroke-linejoin fill-rule clip-rule clip-path mask opacity cx cy r rx ry x y width height x1 x2 y1 y2 points transform gradientUnits gradientTransform offset stop-color stop-opacity maskUnits maskContentUnits".split(
                            " ",
                        ),
                    );
                    const images = [];
                    function copy(el) {
                        if (el.nodeType === Node.TEXT_NODE) return document.createTextNode(el.textContent);
                        if (!(el instanceof Element)) return null;
                        const tag = el.localName;
                        if (el.classList.contains("arb-skip-link")) return null;
                        if (!tags.has(tag) && !vectorTags.has(tag)) {
                            if (!["dialog", "details"].includes(tag)) return null;
                        }
                        const cs = getComputedStyle(el);
                        const isSvg = el instanceof SVGElement;
                        if (
                            (!isSvg || tag === "svg") &&
                            (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0)
                        )
                            return null;
                        if (cs.clipPath.startsWith("inset(50%")) return null;
                        const out = isSvg
                            ? document.createElementNS(el.namespaceURI, tag)
                            : document.createElement(tags.has(tag) ? tag : "section");
                        if (isSvg) {
                            const prefix = `${id.replace(/[^a-z0-9]/gi, "-")}-${width}-`;
                            for (const attr of el.attributes) {
                                if (!vectorAttrs.has(attr.name)) continue;
                                let value = attr.value;
                                if (attr.name === "id") value = prefix + value;
                                if (attr.name === "href" || attr.name === "xlink:href") {
                                    if (!value.startsWith("#")) continue;
                                    value = `#${prefix}${value.slice(1)}`;
                                }
                                if (value.includes("url(")) {
                                    const match = /^url\(#([-\w:.]+)\)$/.exec(value);
                                    if (!match) continue;
                                    value = `url(#${prefix}${match[1]})`;
                                }
                                out.setAttributeNS(attr.namespaceURI, attr.name, value);
                            }
                        }
                        for (const key of properties) {
                            const value = cs.getPropertyValue(key);
                            if (!value.includes("url(")) out.style.setProperty(key, value);
                        }
                        out.style.fontFamily = "Inter, sans-serif";
                        if (cs.position === "fixed") out.style.position = "absolute";
                        if (el instanceof HTMLImageElement && el.currentSrc) {
                            out.setAttribute("src", `figma-image-${images.push(el.currentSrc) - 1}-end`);
                            if (el.parentElement?.classList.contains("aksel-link-card__image-container")) {
                                out.style.position = "static";
                            }
                        }
                        if (el instanceof HTMLInputElement) {
                            out.setAttribute("type", el.type === "checkbox" || el.type === "radio" ? el.type : "text");
                            if (el.value && el.type !== "password") out.setAttribute("value", el.value);
                            if (el.checked) out.setAttribute("checked", "");
                        }
                        if (el instanceof HTMLOptionElement && el.selected) out.setAttribute("selected", "");
                        for (const child of el.childNodes) {
                            const clone = copy(child);
                            if (clone) out.append(clone);
                        }
                        return out;
                    }
                    const wrapper = document.createElement("section");
                    wrapper.className = "capture-screen";
                    wrapper.setAttribute("aria-label", `${id} · ${width}`);
                    wrapper.style.width = `${width}px`;
                    wrapper.style.minHeight = `${document.documentElement.scrollHeight}px`;
                    wrapper.style.background = getComputedStyle(document.body).backgroundColor;
                    const app = document.querySelector("#__next");
                    for (const child of [
                        ...(app?.children ?? []),
                        ...Array.from(document.body.children).filter((e) => e !== app),
                    ]) {
                        const result = copy(child);
                        if (result) wrapper.append(result);
                    }
                    return { html: wrapper.outerHTML, images };
                },
                { id: screen.id, width: v.width },
            );
            let section = html;
            for (const [i, url] of images.entries()) {
                section = section.replace(`figma-image-${i}-end`, await inlineImage(new URL(url)));
            }
            sections.push(section);
        }
        const name = `batch-${String(start / batchSize + 1).padStart(2, "0")}.html`;
        const document = `<!doctype html><meta charset="utf-8"><style>${css}</style>${sections.join("")}`;
        if (Buffer.byteLength(document) > 50_000_000) throw new Error(`${name} exceeds the Figma import size limit`);
        await writeFile(join(output, name), document);
        exportIndex.push({ name, screens: batch.map(({ screen, v }) => `${screen.id} · ${v.width}`) });
        console.log(`${name}: ${batch.length} screens`);
    }
    await writeFile(join(output, "index.json"), `${JSON.stringify(exportIndex, null, 2)}\n`);
} finally {
    await browser.close();
}
