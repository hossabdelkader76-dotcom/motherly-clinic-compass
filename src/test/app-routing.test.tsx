import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the library list for /library", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/library");

    expect(matches.at(-1)?.routeId).toBe("/library/");
  });

  // Regression: library.tsx used to be a parent route with no <Outlet />,
  // so article URLs rendered the list instead of the article body.
  it("matches the article page (not the list) for /library/<slug>", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/library/sample-pregnancy-follow-up");

    expect(matches.at(-1)?.routeId).toBe("/library/$slug");
    expect(matches.map((m) => m.routeId)).not.toContain("/library/");
  });

  it("matches the reset-password page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/reset-password");

    expect(matches.at(-1)?.routeId).toBe("/reset-password");
  });
});
