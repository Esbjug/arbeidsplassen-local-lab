import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { createServer, request } from "node:http";
import { fileURLToPath } from "node:url";
import { searchApi } from "./search-api.mjs";
import { checkSearchRevision, searchDirectory } from "./setup-search.mjs";

checkSearchRevision();
const nextSearch = `${searchDirectory}/node_modules/next/dist/bin/next`;
if (!existsSync(nextSearch)) {
    throw new Error("Missing pam-stillingsok dependencies. Run npm run setup:search:sources or npm run setup:search.");
}

const host = "127.0.0.1";
const port = Number(process.argv[2] ?? 3104);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw new Error("Expected a preview port from 1024 to 65535.");
const origin = `http://${host}:${port}`;
const hostEnv = Object.fromEntries(
    ["PATH", "HOME", "TMPDIR", "LANG", "LC_ALL"]
        .filter((key) => process.env[key])
        .map((key) => [key, process.env[key]]),
);
const children = [];
const servers = [];
let stopping = false;
const stop = () => {
    if (stopping) return;
    stopping = true;
    for (const child of children) child.kill();
    for (const server of servers) {
        server.close();
        server.closeAllConnections();
    }
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

async function listen(server, onPort = 0) {
    server.listen(onPort, host);
    await once(server, "listening");
    servers.push(server);
    return server.address().port;
}

async function freePort() {
    const server = createServer();
    const available = await listen(server);
    await new Promise((resolve) => server.close(resolve));
    return available;
}

function startNext(bin, cwd, args, env) {
    const child = spawn(process.execPath, [bin, "dev", "--hostname", host, "--port", String(args.port), ...args.next], {
        cwd,
        env: { ...hostEnv, NEXT_TELEMETRY_DISABLED: "1", ...env },
        stdio: "inherit",
    });
    children.push(child);
    child.on("exit", (code) => {
        if (!stopping) {
            console.error(`Next.js preview process stopped (${code ?? "signal"}).`);
            process.exitCode = 1;
            stop();
        }
    });
}

function waitForApp(url, accept) {
    return (async () => {
        for (let attempt = 0; attempt < 120 && !stopping; attempt++) {
            try {
                const response = await fetch(url, { signal: AbortSignal.timeout(2000), redirect: "manual" });
                await response.body?.cancel();
                if (accept(response.status)) return;
            } catch (error) {
                if (error.name !== "TypeError" && error.name !== "TimeoutError") throw error;
            }
            await new Promise((resolve) => setTimeout(resolve, 500));
        }
        throw new Error(`Preview did not become ready: ${url}`);
    })();
}

const browserPolicy =
    "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; frame-src 'none'; worker-src 'self' blob:; form-action 'self'; base-uri 'self'";

function legacyRequest(req) {
    const { pathname } = new URL(req.url, origin);
    return /^\/old(?:\/|$)/.test(pathname) || /^\/_next\/webpack-hmr\/old(?:\/|$)/.test(pathname);
}

try {
    const apiPort = await listen(
        createServer((req, res) => {
            searchApi(req, res).catch((error) => {
                console.error("Search fixture request failed:", error.message);
                res.destroy();
            });
        }),
    );
    const apiOrigin = `http://${host}:${apiPort}`;
    const legacyPort = await freePort();
    const searchPort = await freePort();
    const forward = (req) => {
        const headers = { ...req.headers, host: `${host}:${port}` };
        delete headers.authorization;
        delete headers.forwarded;
        delete headers["x-forwarded-host"];
        delete headers["x-forwarded-port"];
        delete headers["x-forwarded-proto"];
        return request({
            host,
            port: legacyRequest(req) ? legacyPort : searchPort,
            path: req.url,
            method: req.method,
            headers,
        });
    };
    const gateway = createServer((req, res) => {
        if (req.headers.host !== `${host}:${port}`) return res.writeHead(421).end("Use the loopback preview URL.");
        if (req.method === "GET" && new URL(req.url, origin).pathname === "/api/auth/status") {
            return res
                .writeHead(200, { "content-type": "application/json", "cache-control": "no-store" })
                .end(JSON.stringify({ ok: true, isAuthenticated: false }));
        }
        if (req.url.startsWith("/oauth2/"))
            return res.writeHead(501).end("Sign-in is not enabled in the upstream preview.");
        const upstream = forward(req);
        upstream.on("response", (response) => {
            const headers = {
                ...response.headers,
                "referrer-policy": "no-referrer",
                "x-robots-tag": "noindex, nofollow",
            };
            const policy = headers["content-security-policy"];
            headers["content-security-policy"] = policy ? [policy, browserPolicy] : browserPolicy;
            res.writeHead(response.statusCode, headers);
            response.pipe(res);
        });
        upstream.on("error", (error) => {
            console.error("Could not reach the local frontend:", error.message);
            if (res.headersSent) res.destroy(error);
            else res.writeHead(502).end("The local frontend is not ready.");
        });
        res.on("close", () => upstream.destroy());
        req.pipe(upstream);
    });
    gateway.on("upgrade", (req, socket, head) => {
        const { pathname } = new URL(req.url, origin);
        if (
            req.headers.host !== `${host}:${port}` ||
            req.headers.origin !== origin ||
            !(pathname === "/_next/hmr" || /^\/_next\/webpack-hmr\/old(?:\/|$)/.test(pathname))
        ) {
            socket.destroy();
            return;
        }
        const upstream = forward(req);
        socket.on("error", () => upstream.destroy());
        upstream.on("upgrade", (response, peer, remainder) => {
            socket.on("error", () => peer.destroy());
            peer.on("error", () => socket.destroy());
            socket.write(
                `HTTP/1.1 101 Switching Protocols\r\n${response.rawHeaders
                    .map((v, i) => (i % 2 ? `${v}\r\n` : `${v}: `))
                    .join("")}\r\n`,
            );
            peer.write(head);
            socket.write(remainder);
            socket.pipe(peer).pipe(socket);
            socket.on("close", () => peer.destroy());
            peer.on("close", () => socket.destroy());
        });
        upstream.on("error", () => socket.destroy());
        upstream.on("response", () => socket.destroy());
        upstream.end();
    });
    await listen(gateway, port);
    startNext(
        fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url)),
        process.cwd(),
        { port: legacyPort, next: [] },
        { MOCK_BACKEND: "true", MOCK_SEARCH_ORIGIN: origin },
    );
    startNext(
        nextSearch,
        searchDirectory,
        {
            port: searchPort,
            next: ["--webpack"],
        },
        {
            NODE_OPTIONS: `--require=${JSON.stringify(
                fileURLToPath(new URL("./search-loopback.cjs", import.meta.url)),
            )}`,
            PROTOTYPE_ALLOWED_PORTS: `${apiPort},${searchPort}`,
            PAMSEARCHAPI_URL: apiOrigin,
            PAM_GEOGRAFI_API_URL: `${apiOrigin}/geo`,
            PAMADUSER_URL: `${apiOrigin}/aduser`,
            INTEREST_API_URL: `${apiOrigin}/interest`,
            ARBEIDSPLASSEN_METRICS_API_URL: "",
            NEXT_PUBLIC_BASE_URL: origin,
            NEXT_PUBLIC_DISABLE_IMAGE_OPTIMIZATION: "true",
            OTEL_SDK_DISABLED: "true",
            PROJECT_XMAS_ENABLED: process.env.PROTOTYPE_XMAS === "false" ? "false" : "true",
            SEARCH_API_V2_ENABLED: "true",
        },
    );
    await Promise.all([
        waitForApp(`${origin}/old/prototype`, (status) => status === 200),
        waitForApp(`${origin}/stillinger`, (status) => status === 200),
    ]);
    console.log(`Prototype: ${origin}/old/prototype | Search: ${origin}/stillinger | Latest frontend: ${origin}/`);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
    stop();
}
