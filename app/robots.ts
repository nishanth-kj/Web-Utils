import { MetadataRoute } from "next";

export const dynamic = "force-static";

// Pages we keep out of search (/settings, /documentation, /ide, Coming Soon catalog
// slugs) say so with a `noindex` robots meta tag. They must stay crawlable:
// Google only sees `noindex` on pages it is allowed to fetch, and a disallowed
// URL can still be indexed from links, without a snippet.
export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
        },
        sitemap: "https://webutils.site/sitemap.xml",
    };
}
