import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const searchDirectory = fileURLToPath(new URL("../.local-search", import.meta.url));
export const searchRevision = "ed521de60d0c36702a61ae3b7c7f1ee31c6d5780";

function git(args, cwd = searchDirectory) {
    return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

export function checkSearchRevision() {
    if (!existsSync(`${searchDirectory}/.git`) || git(["rev-parse", "HEAD"]) !== searchRevision) {
        throw new Error(`Expected pam-stillingsok at ${searchRevision}. Run npm run setup:search.`);
    }
}

export function ensureSearchCheckout() {
    if (!existsSync(searchDirectory)) {
        git(["init", searchDirectory], process.cwd());
        git(["remote", "add", "origin", "https://github.com/navikt/pam-stillingsok.git"]);
        git(["fetch", "--depth", "1", "origin", searchRevision]);
        git(["checkout", "--detach", "FETCH_HEAD"]);
    }
    checkSearchRevision();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    ensureSearchCheckout();
    execFileSync("pnpm", ["install", "--frozen-lockfile", "--ignore-scripts"], {
        cwd: searchDirectory,
        stdio: "inherit",
    });
}
