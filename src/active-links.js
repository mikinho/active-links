/**
 * active-links.js
 * High-performance active class toggling for modern browsers.
 *
 * @copyright 2025 Michael Welter <me@mikinho.com>
 * @license MIT
 * @version __VERSION__
 */

(function () {
    "use strict";

    // The build script injects the package version.
    const VERSION = "__VERSION__";

    const CONFIG = {
        version: VERSION, 
        ancestorClass: "is-ancestor",
        activeClass: "is-active",
        ignoredParams: [
            "utm_source", "utm_medium", "utm_campaign", 
            "fbclid", "gclid", "ref"
        ]
    };

    /**
     * Helper: Removes trailing slash from a path string 
     * unless it is the root "/".
     */
    function stripTrailingSlash(pathname) {
        if (pathname.length > 1 && pathname.endsWith("/")) {
            return pathname.slice(0, -1);
        }
        return pathname;
    }

    /**
     * Cleans a URL string by removing ignored parameters
     * and normalizing trailing slashes.
     */
    function getCleanUrl(urlString) {
        try {
            const url = new URL(urlString, window.location.origin);
            
            // Normalize Slash (e.g. "/foo/" -> "/foo")
            url.pathname = stripTrailingSlash(url.pathname);

            // Clean Params
            if (url.search) {
                const params = url.searchParams;
                // Remove ignored params
                for (let i = 0; i < CONFIG.ignoredParams.length; ++i) {
                    params.delete(CONFIG.ignoredParams[i]);
                }
                // Sort for consistency
                params.sort();
            }

            return url.href;
        } catch (e) {
            return urlString;
        }
    }

    // Track only classes we added. Detached links must not be kept alive.
    const assigned = new WeakMap();

    function applyClass(link, next) {
        const previous = assigned.get(link);
        if (previous && previous !== next) {
            link.classList.remove(previous);
            assigned.delete(link);
        }
        if (next && !link.classList.contains(next)) {
            link.classList.add(next);
            assigned.set(link, next);
        }
    }

    function matchLink(link, currentUrl, currentPath) {
        if (!link.hasAttribute("href") || link.origin !== location.origin ||
            (link.protocol !== "http:" && link.protocol !== "https:")) {
            return null;
        }

        const path = stripTrailingSlash(link.pathname);
        const base = link.origin + path;
        const url = link.search ? getCleanUrl(link.href) : base + link.hash;
        if (url === currentUrl) {
            return CONFIG.activeClass;
        }

        // Only a strict parent path can match. Query and fragment links are exact-only.
        if (url === base && path !== "/" && currentPath.startsWith(path + "/")) {
            return CONFIG.ancestorClass;
        }
        return null;
    }

    function updateLinks(links) {
        const currentUrl = getCleanUrl(location.href);
        const currentPath = stripTrailingSlash(location.pathname);
        for (const link of links) {
            applyClass(link, matchLink(link, currentUrl, currentPath));
        }
    }

    function setActiveClasses() {
        updateLinks(document.links);
    }

    // A framework may render after the History event. Process only changed links
    // and ignore class mutations so our own updates cannot trigger another pass.
    function updateRenderedLinks(records) {
        const links = new Set();
        for (const record of records) {
            if (record.type === "attributes") {
                if (record.target.matches("a, area")) links.add(record.target);
                continue;
            }
            for (const node of record.addedNodes) {
                if (node.nodeType !== Node.ELEMENT_NODE) continue;
                if (node.matches("a, area")) links.add(node);
                for (const link of node.querySelectorAll("a, area")) links.add(link);
            }
        }
        if (links.size) updateLinks(links);
    }

    /**
     * Initialize listeners and Monkey Patch History API
     * so we detect SPA navigation (React, Vue, Next.js, etc.)
     */
    function init() {
        // Run on initial load
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", setActiveClasses);
        } else {
            setActiveClasses();
        }

        const observer = new MutationObserver(updateRenderedLinks);
        observer.observe(document, {
            childList: true,
            subtree: true,
            attributeFilter: ["href"]
        });

        window.addEventListener("hashchange", setActiveClasses);
        window.addEventListener("popstate", setActiveClasses);

        // Monkey patch pushState and replaceState
        const originalPushState = history.pushState;
        history.pushState = function () {
            originalPushState.apply(this, arguments);
            setTimeout(setActiveClasses, 0);
        };

        const originalReplaceState = history.replaceState;
        history.replaceState = function () {
            originalReplaceState.apply(this, arguments);
            setTimeout(setActiveClasses, 0);
        };
    }

    // Start the engine
    init();
})();