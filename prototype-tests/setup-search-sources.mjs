import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ensureSearchCheckout, searchDirectory } from "./setup-search.mjs";

const archives = join(searchDirectory, ".source-packages");
const gitRun = (args, cwd = searchDirectory) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const run = (cwd, command, ...args) => execFileSync(command, args, { cwd, stdio: "inherit" });
const pnpm = (cwd, ...args) => run(cwd, "pnpm", ...args);
const yarn = (cwd, ...args) =>
    execFileSync("npm", ["exec", "--yes", "--package=@yarnpkg/cli-dist@4.18.1", "--", "yarn", ...args], {
        cwd,
        stdio: "inherit",
        env: { ...process.env, YARN_ENABLE_SCRIPTS: "false" },
    });

function source(name, repo, revision) {
    const cwd = join(searchDirectory, `.source-${name}`);
    if (!existsSync(join(cwd, ".git"))) {
        gitRun(["init", "-q", cwd]);
        gitRun(["fetch", "-q", "--depth", "1", `https://github.com/${repo}.git`, revision], cwd);
        gitRun(["checkout", "-q", "--detach", "FETCH_HEAD"], cwd);
    }
    if (gitRun(["rev-parse", "HEAD"], cwd) !== revision) throw new Error(`Unexpected ${repo} revision in ${cwd}`);
    return cwd;
}

function version(cwd, expected) {
    const pkg = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8"));
    if (pkg.version !== expected) throw new Error(`Expected ${pkg.name}@${expected}, found ${pkg.version}`);
}

const local = new Map();
function pack(cwd, name, release, method = "pnpm") {
    const file = join(archives, `${name.slice(1).replace("/", "-")}-${release}.tgz`);
    version(cwd, release);
    if (method === "yarn") yarn(cwd, "pack", "--out", file);
    else if (method === "npm") run(cwd, "npm", "pack", "--ignore-scripts", "--pack-destination", archives);
    else pnpm(cwd, "pack", "--pack-destination", archives);
    const integrity = createHash("sha512").update(readFileSync(file)).digest("base64");
    local.set(`${name}@${release}`, { integrity: `sha512-${integrity}`, tarball: pathToFileURL(file).href });
}

async function install() {
    ensureSearchCheckout();
    mkdirSync(archives, { recursive: true });

    const design = source("design", "navikt/arbeidsplassen-design", "883422e7732a71ba080020ac9ed0cb25bbb78d21");
    pnpm(design, "install", "--frozen-lockfile", "--ignore-scripts");
    pnpm(design, "--filter", "@navikt/arbeidsplassen-react", "build");
    pack(join(design, "src/packages/arbeidsplassen-react"), "@navikt/arbeidsplassen-react", "12.1.2");
    pack(join(design, "src/packages/arbeidsplassen-css"), "@navikt/arbeidsplassen-css", "10.1.0");
    pack(join(design, "src/packages/arbeidsplassen-theme"), "@navikt/arbeidsplassen-theme", "10.0.6");

    const oasis = source("oasis", "navikt/oasis", "e175f477110b3f0a5a873ddc63fafc79810bc701");
    run(oasis, "npm", "ci", "--ignore-scripts", "--no-audit");
    run(oasis, "npm", "run", "build-lib");
    run(
        oasis,
        "npm",
        "version",
        "-w",
        "oasis",
        "--allow-same-version",
        "--no-git-tag-version",
        "--ignore-scripts",
        "3.8.0",
    );
    pack(join(oasis, "oasis"), "@navikt/oasis", "3.8.0", "npm");

    const apm = source("apm", "nais/apm", "46a06db8d8f72da68cfc2ed4ed86fe433e64dc6a");
    pnpm(apm, "install", "--frozen-lockfile", "--ignore-scripts");
    pnpm(apm, "run", "build");
    pack(apm, "@nais/apm", "0.7.3");

    const logger = source("logger", "navikt/pino-logger", "a8de9840979e7b7773d095ddd6b04b22d77f7971");
    yarn(logger, "workspaces", "focus", "@navikt/pino-logger", "@navikt/next-logger");
    yarn(logger, "workspace", "@navikt/pino-logger", "build");
    yarn(logger, "workspace", "@navikt/next-logger", "build");
    pack(join(logger, "libs/pino-logger"), "@navikt/pino-logger", "5.0.2", "yarn");
    pack(join(logger, "libs/next-logger"), "@navikt/next-logger", "5.0.2", "yarn");

    const path = join(searchDirectory, "pnpm-lock.yaml");
    const original = readFileSync(path, "utf8");
    const pattern =
        /integrity: (\S+), tarball: https:\/\/npm\.pkg\.github\.com\/download\/(@[^/]+\/[^/]+)\/([^/]+)\/[a-f0-9]+/g;
    const replacements = await Promise.all(
        [...original.matchAll(pattern)].map(async ([entry, hash, name, release]) => {
            const key = `${name}@${release}`;
            if (local.has(key)) return [entry, local.get(key)];
            if (!/^@navikt\/(?:aksel-.+|ds-.+|fnrvalidator)$/.test(name)) {
                throw new Error(`No public source configured for ${key}`);
            }
            const response = await fetch(`https://registry.npmjs.org/${name}/${release}`);
            if (!response.ok) throw new Error(`Could not resolve ${key} on npm: HTTP ${response.status}`);
            const { dist } = await response.json();
            if (dist.integrity !== hash && name !== "@navikt/fnrvalidator")
                throw new Error(`Unexpected npm hash for ${key}`);
            if (new URL(dist.tarball).origin !== "https://registry.npmjs.org")
                throw new Error(`Unexpected npm origin for ${key}`);
            return [entry, dist];
        }),
    );
    if (replacements.length === 0) throw new Error("No package URLs found in the upstream lockfile.");
    const entries = new Map(replacements);
    const transformed = original.replace(pattern, (entry) => {
        const { integrity, tarball } = entries.get(entry);
        return `integrity: ${integrity}, tarball: ${tarball}`;
    });

    writeFileSync(path, transformed);
    try {
        pnpm(searchDirectory, "install", "--frozen-lockfile", "--ignore-scripts");
    } finally {
        writeFileSync(path, original);
    }
}

await install().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
