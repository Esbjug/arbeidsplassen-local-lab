import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { screens, viewports } from "../src/mock/screens.mjs";

const captures = process.argv[2] ?? "test-results/prototype";
const output = join(captures, "reference-boards");
const boardSize = 9;
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const style = `
    * { box-sizing: border-box; }
    body { margin: 0; padding: 40px; background: #eef3f6; color: #003141; font: 20px system-ui; }
    h1 { font-size: 36px; margin: 0 0 8px; }
    p { margin: 0 0 32px; }
    main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
    article { padding: 16px; background: white; border-radius: 12px; min-width: 0; }
    h2 { font-size: 18px; margin: 0 0 12px; overflow-wrap: anywhere; }
    .pair { display: grid; grid-template-columns: 3fr 1fr; gap: 12px; align-items: start; }
    figure { margin: 0; min-width: 0; }
    figcaption { font-size: 16px; margin-bottom: 8px; }
    img { width: 100%; height: auto; max-height: 1050px; object-fit: contain; object-position: top; }
`;

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await mkdir(output, { recursive: true });

    for (let start = 0; start < screens.length; start += boardSize) {
        const batch = screens.slice(start, start + boardSize);
        const cards = await Promise.all(
            batch.map(async ({ id }, index) => {
                const figures = await Promise.all(
                    viewports.map(async ({ width }) => {
                        const name = `${id}-${width}`;
                        const image = await readFile(join(captures, `screens-${name}`, `${name}.png`));
                        return `<figure><figcaption>${width} px</figcaption><img alt="" src="data:image/png;base64,${image.toString(
                            "base64",
                        )}"></figure>`;
                    }),
                );
                return `<article><h2>${start + index + 1}. ${escape(id)}</h2><div class="pair">${figures.join(
                    "",
                )}</div></article>`;
            }),
        );
        await page.setContent(`<!doctype html><html lang="nb"><meta charset="utf-8"><style>${style}</style>
            <h1>Skjermoversikt · ${start + 1}–${start + batch.length} av ${screens.length}</h1>
            <p>Lokale skjermbilder med fiktive data. Hver side eller tilstand vises på skrivebord og mobil.</p>
            <main>${cards.join("")}</main></html>`);
        await page.evaluate(() => Promise.all(Array.from(document.images, (image) => image.decode())));
        await page.screenshot({ path: join(output, `oversikt-${start / boardSize + 1}.png`), fullPage: true });
    }

    console.log(`Skjermoversikten er lagret i ${output}`);
} finally {
    await browser.close();
}
