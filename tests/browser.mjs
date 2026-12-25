import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { chromium } from "playwright-core";

// Intercept all requests so the browser exercises real URL and History behavior offline.
const origin = "https://navigation.example.invalid";
async function fixture(t, script, body) {
    const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
    t.after(() => browser.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(3000);
    await page.route("**/*", route => {
        if (route.request().resourceType() !== "document") return route.abort();
        return route.fulfill({ contentType: "text/html", body: "<!doctype html>" + body });
    });
    await page.goto(origin + "/apps/item?a=1&b=2&utm_source=fixture");
    await page.addScriptTag({ content: script });
    return page;
}

async function classes(page) {
    return page.locator("[id]").evaluateAll(elements =>
        Object.fromEntries(elements.map(element => [element.id, element.className]))
    );
}

for (const file of ["src/active-links.js", "dist/active-links.js", "dist/active-links.min.js"]) {
    const script = readFileSync(new URL("../" + file, import.meta.url), "utf8");
    describe(file, () => {
        it("preserves pre-existing state and removes only classes it added", async t => {
            const page = await fixture(t, script, `
                <button id="control" class="is-active">Toggle</button>
                <a id="owned" class="is-ancestor" href="/apps">Apps</a>
                <a id="item" class="custom" href="/apps/item?b=2&a=1">Item</a>
                <a id="next" href="/next">Next</a>`);
            await page.evaluate(() => history.pushState({}, "", "/next"));
            await page.locator("#next.is-active").waitFor();
            assert.deepEqual(await classes(page), {
                control: "is-active", owned: "is-ancestor", item: "custom", next: "is-active"
            });
        });

        it("matches whole ancestor segments and keeps exact matches distinct", async t => {
            const page = await fixture(t, script, `
                <a id="root" href="/">Root</a>
                <a id="prefix" href="/app">Prefix</a>
                <a id="parent" href="/apps/">Parent</a>
                <a id="query" href="/apps/item?a=1">Partial query</a>
                <a id="exact" href="/apps/item/?b=2&a=1">Exact</a>
                <a id="outside" href="https://external.invalid/apps">External</a>
                <a id="mail" href="mailto:test@example.invalid">Mail</a>`);
            assert.deepEqual(await classes(page), {
                root: "", prefix: "", parent: "is-ancestor", query: "",
                exact: "is-active", outside: "", mail: ""
            });
        });

        it("updates late, nested and retargeted links after SPA navigation", async t => {
            const page = await fixture(t, script, '<a id="marker" href="/late">Marker</a>');
            await page.evaluate(() => history.replaceState({}, "", "/late"));
            // Wait for the initial navigation refresh before rendering the new subtree.
            await page.locator("#marker.is-active").waitFor();
            await page.evaluate(() => {
                document.body.insertAdjacentHTML("beforeend", '<nav><a id="late" href="/late">Late</a></nav>');
            });
            await page.locator("#late.is-active").waitFor();
            await page.locator("#late").evaluate(link => link.href = "/other");
            await page.locator("#late.is-active").waitFor({ state: "detached" });
            await page.locator("#late").evaluate(link => link.href = "/late");
            await page.locator("#late.is-active").waitFor();
            await page.locator("#late").evaluate(link => link.removeAttribute("href"));
            await page.locator("#late.is-active").waitFor({ state: "detached" });
        });
    });
}
