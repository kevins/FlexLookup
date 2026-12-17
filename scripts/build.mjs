import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");

if (!existsSync(join(root, "node_modules"))) throw new Error("Run npm ci first.");

const { version } = JSON.parse(read("package.json"));
const manifest = read("FlexLookup/ControlManifest.Input.xml");
const control = /<control [^>]*>/.exec(manifest)[0];
const name = `${/namespace="([^"]+)"/.exec(control)[1]}.${/constructor="([^"]+)"/.exec(control)[1]}`;
const versions = [...manifest.matchAll(/<(?:control|resx)\s[^>]*>/g)].map((m) => /\sversion="([^"]+)"/.exec(m[0])?.[1]);
if (versions.length < 2 || versions.some((v) => v !== version) || !read("solution/src/Other/Solution.xml").includes(`<Version>${version}.0</Version>`)) {
    throw new Error(`The manifest and the solution must have version ${version} from package.json. Run: python scripts/manifest.py`);
}
console.log(`Building ${name} ${version}`);

for (const folder of ["out", "obj", "solution/bin", "solution/obj"]) rmSync(join(root, folder), { recursive: true, force: true });
execSync("dotnet build -c Release -nologo -v:minimal", { cwd: join(root, "solution"), stdio: "inherit" });

const built = read("out/controls/FlexLookup/ControlManifest.xml");
for (const [, property] of manifest.matchAll(/<property name="([^"]+)"/g)) {
    if (!built.includes(`name="${property}"`)) throw new Error(`The built manifest has no ${property}: the package is stale.`);
}
const lines = read("out/controls/FlexLookup/bundle.js").split("\n").length;
if (lines > 50) throw new Error(`bundle.js has ${lines} lines: it isn't a production build.`);

const output = join(root, "solution/bin/Release");
const packages = readdirSync(output).filter((file) => file.endsWith(".zip"));
if (packages.length !== 2) throw new Error(`Expected a managed and an unmanaged package, found: ${packages.join(", ") || "none"}.`);
mkdirSync(join(root, "dist"), { recursive: true });
for (const file of packages) {
    const target = file.includes("_managed") ? "FlexLookup_managed.zip" : "FlexLookup_unmanaged.zip";
    copyFileSync(join(output, file), join(root, "dist", target));
    console.log(`dist/${target}`);
}
