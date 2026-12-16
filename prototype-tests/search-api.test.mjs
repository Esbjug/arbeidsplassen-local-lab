import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { searchApi } from "./search-api.mjs";

async function mockServer(t) {
    const server = createServer(searchApi).listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());
    return `http://127.0.0.1:${server.address().port}`;
}

async function search(origin, params) {
    const response = await fetch(`${origin}/api/ad/_search/v2`, {
        method: "POST",
        body: JSON.stringify({ params }),
    });
    assert.equal(response.status, 200);
    return response.json();
}

test("upstream search and detail contracts share a synthetic ad identifier", async (t) => {
    const origin = await mockServer(t);
    const results = await search(origin, { q: ["KAFÉ"], workLanguage: ["Engelsk"], extent: ["Deltid"] });
    assert.equal(results.hits.total.value, 1);
    const ad = results.hits.hits[0];
    assert.equal(ad._source.title, "Sommerjobb på kafé");
    assert.equal(results.aggregations.workLanguage.values.buckets[0].doc_count, 1);
    assert.equal(results.aggregations.counties.nestedLocations.values.buckets[0].key, "TROMS");
    const response = await fetch(`${origin}/api/ad/${ad._id}?_source_includes=id,title`);
    assert.equal(response.status, 200);
    assert.equal((await response.json())._source.uuid, ad._source.uuid);
    assert.equal((await fetch(`${origin}/api/ad/unknown`)).status, 404);
});

test("empty and baseline searches preserve totals and distinguish geodata from unsupported services", async (t) => {
    const origin = await mockServer(t);
    const baseline = await search(origin, { size: 0 });
    assert.equal(baseline.hits.total.value, 3);
    assert.deepEqual(baseline.hits.hits, []);
    assert.equal((await search(origin, { q: ["ingen-treff"] })).hits.total.value, 0);
    const geo = await fetch(`${origin}/geo/innen-avstand/5003`);
    const { postnummer } = await geo.json();
    assert.equal((await search(origin, { withinDrivingDistance: { postcodes: postnummer } })).hits.total.value, 1);
    assert.equal((await fetch(`${origin}/aduser/favourites`)).status, 404);
});

test("youth and seasonal shortcuts narrow the same fixture index", async (t) => {
    const origin = await mockServer(t);
    const baseline = await search(origin, {});
    assert.deepEqual(
        baseline.aggregations.published.range.buckets.map(({ doc_count }) => doc_count),
        [1, 2, 3],
    );
    assert.equal((await search(origin, { under18: ["true"], published: "now-3d" })).hits.total.value, 2);
    const result = await search(origin, { isXmasJob: true, experience: ["ingen krav til arbeidserfaring"] });
    assert.deepEqual(
        result.hits.hits.map(({ _source }) => _source.title),
        ["Lagermedarbeider"],
    );
});

test("the upstream process can fetch the mock but cannot open other network connections", async (t) => {
    const origin = await mockServer(t);
    const otherOrigin = await mockServer(t);
    const preload = fileURLToPath(new URL("./search-loopback.cjs", import.meta.url));
    await promisify(execFile)(
        process.execPath,
        [
            "--require",
            preload,
            "-e",
            `
        const assert = require("node:assert/strict");
        const http = require("node:http");
        (async () => {
            assert.equal((await fetch(${JSON.stringify(origin + "/geo/fylker")})).status, 200);
            await assert.rejects(() => fetch(${JSON.stringify(otherOrigin)}),
                (error) => error.cause?.message === "Outbound socket blocked in the local search prototype");
            assert.throws(() => http.get("http://example.invalid"), /Outbound socket blocked/);
        })().catch((error) => { console.error(error); process.exitCode = 1; });
    `,
        ],
        {
            env: { ...process.env, PROTOTYPE_ALLOWED_PORTS: new URL(origin).port },
        },
    );
});
