import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const command = args[0] ?? "dev";
const env = { ...process.env };

if (command === "typegen") {
  for (const rel of [".next/types", ".next/dev/types"]) {
    fs.rmSync(path.resolve(process.cwd(), rel), { recursive: true, force: true });
  }
}

function shouldFallbackToWasmOnWindows() {
  if (process.platform !== "win32") return false;
  try {
    // Probe whether Windows Application Control permits loading the native SWC addon.
    require(`@next/swc-win32-${process.arch}-msvc`);
    return false;
  } catch {
    return true;
  }
}

let finalArgs = [...args];
if (shouldFallbackToWasmOnWindows()) {
  try {
    const wasmPkgPath = require.resolve("@next/swc-wasm-nodejs/package.json");
    env.NEXT_TEST_WASM_DIR = path.dirname(wasmPkgPath);
    if (command === "dev" || command === "build") {
      finalArgs = finalArgs.filter((arg) => arg !== "--turbopack" && arg !== "--turbo");
      if (!finalArgs.includes("--webpack")) {
        finalArgs.push("--webpack");
      }
    }
  } catch {
    // Let Next.js handle standard binding resolution if WASM package is absent.
  }
}

const nextBin = require.resolve("next/dist/bin/next");
const child = spawn(process.execPath, [nextBin, ...finalArgs], {
  stdio: "inherit",
  env,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
