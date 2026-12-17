#!/usr/bin/env node
// Drive Safari on a booted iOS Simulator through safaridriver (W3C WebDriver).
//
// Usage: node sim-driver.mjs --port <safaridriver port> --udid <udid> --url <url>
//            [--steps steps.json] [--shots <dir>]
//
// Steps run in order; each prints one JSON line. Expressions are JavaScript run in the page.
//   { "wait": "<expr returning true>", "timeout": 30000 }   poll until true
//   { "tap": "<expr returning an element>" }                 touch tap at its centre
//   { "measure": "<expr returning JSON-able data>" }         print the value
//   { "viewport": true }                                     innerHeight, visualViewport, focus
//   { "shot": "<name>" }                                     simctl screenshot to --shots/<name>.png
//   { "sleep": 1000 }
// Without --steps it opens the URL, prints the viewport and takes one shot.
// Exit codes: 0 done, 1 a step failed, 2 usage error.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
    options: {
        port: { type: "string" },
        udid: { type: "string" },
        url: { type: "string" },
        steps: { type: "string" },
        shots: { type: "string", default: process.cwd() },
    },
});
if (!values.port || !values.udid || !values.url) {
    console.error("usage: node sim-driver.mjs --port <port> --udid <udid> --url <url> [--steps file] [--shots dir]");
    process.exit(2);
}

const driver = `http://localhost:${values.port}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function wd(path, body, method = body === undefined ? "GET" : "POST") {
    const response = await fetch(`${driver}${path}`, {
        method,
        headers: { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(`${method} ${path}: ${JSON.stringify(json.value)}`);
    return json.value;
}

const VIEWPORT = `
    const vv = window.visualViewport;
    const a = document.activeElement;
    return {
        innerHeight, innerWidth,
        visualViewport: vv && { height: Math.round(vv.height), offsetTop: Math.round(vv.offsetTop), scale: vv.scale },
        active: a ? a.tagName.toLowerCase() + (a.id ? "#" + a.id : "") : null,
    };`;

// Safari 26 freezes the OS version in its user agent, so the device's runtime comes from simctl.
function deviceInfo(udid) {
    const { devices } = JSON.parse(execFileSync("xcrun", ["simctl", "list", "-j", "devices"], { encoding: "utf8" }));
    for (const [runtime, list] of Object.entries(devices)) {
        const device = list.find((candidate) => candidate.udid === udid);
        if (device) return { device: device.name, runtime: runtime.replace(/^.*SimRuntime\./, ""), state: device.state };
    }
    return { device: null };
}
console.log(JSON.stringify({ device: deviceInfo(values.udid) }));

const steps = values.steps
    ? JSON.parse(readFileSync(values.steps, "utf8"))
    : [{ sleep: 2000 }, { viewport: true }, { shot: "sim-check" }];

const session = await wd("/session", {
    capabilities: {
        alwaysMatch: {
            platformName: "iOS",
            "safari:useSimulator": true,
            "safari:deviceUDID": values.udid,
        },
    },
});
const s = `/session/${session.sessionId}`;
const run = (expression) => wd(`${s}/execute/sync`, { script: expression, args: [] });
// An expression gets a return; a statement body is used as written. Compiling here never runs it.
function returning(source) {
    const asExpression = `return (${source});`;
    try {
        new Function(asExpression);
        return asExpression;
    } catch {
        return source;
    }
}

// The element-click endpoint can report success on a fixed element without the tap reaching it,
// so tap with a touch pointer at the element's centre on the viewport instead.
async function tap(expression) {
    const at = await run(`
        const e = (() => { ${returning(expression)} })();
        if (!e) return null;
        const r = e.getBoundingClientRect();
        return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)];`);
    if (!at) throw new Error(`tap: no element for ${expression}`);
    await wd(`${s}/actions`, {
        actions: [
            {
                type: "pointer",
                id: "finger",
                parameters: { pointerType: "touch" },
                actions: [
                    { type: "pointerMove", duration: 0, x: at[0], y: at[1], origin: "viewport" },
                    { type: "pointerDown", button: 0 },
                    { type: "pause", duration: 90 },
                    { type: "pointerUp", button: 0 },
                ],
            },
        ],
    });
    // Releasing input state is best effort.
    await wd(`${s}/actions`, undefined, "DELETE").catch(() => undefined);
    return at;
}

try {
    await wd(`${s}/url`, { url: values.url });
    for (const step of steps) {
        const print = (result) => console.log(JSON.stringify({ step, result }));
        if (step.wait) {
            const deadline = Date.now() + (step.timeout ?? 30_000);
            while ((await run(returning(step.wait))) !== true) {
                if (Date.now() > deadline) throw new Error(`timed out waiting for ${step.wait}`);
                await sleep(500);
            }
            print("ok");
        } else if (step.tap) {
            print({ tappedAt: await tap(step.tap) });
        } else if (step.measure) {
            print(await run(returning(step.measure)));
        } else if (step.viewport) {
            print(await run(VIEWPORT));
        } else if (step.shot) {
            const file = join(values.shots, `${step.shot}.png`);
            execFileSync("xcrun", ["simctl", "io", values.udid, "screenshot", file], { stdio: "ignore" });
            print({ file });
        } else if (step.sleep) {
            await sleep(step.sleep);
            print("ok");
        } else {
            throw new Error(`unknown step ${JSON.stringify(step)}`);
        }
    }
} catch (error) {
    process.exitCode = 1;
    console.error(String(error));
} finally {
    // The session may already be gone.
    await wd(s, undefined, "DELETE").catch(() => undefined);
}
// Exit explicitly: keep-alive sockets to safaridriver would hold the process open.
process.exit();
