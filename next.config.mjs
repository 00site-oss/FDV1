/** @type {import('next').NextConfig} */
const PAGES = "home|wallet|profile|login|signup|game|admin|terms|privacy|authenticity"; // add a new page here too

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Other sites can't show our pages inside theirs
  headers: async () => [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "X-Content-Type-Options", value: "nosniff" }] }],
  // Every page's address ends in .cgi, like older websites. The addresses without it lead there.
  // /api is left alone: offerwall partners send their postbacks to it.
  redirects: async () => [
    { source: "/", destination: "/index.cgi", permanent: false },
    { source: `/:page(${PAGES})`, destination: "/:page.cgi", permanent: false },
    { source: "/earn/:slug([^/.]+)", destination: "/earn/:slug.cgi", permanent: false },
    { source: "/chat", destination: "/home.cgi", permanent: false }, // used to be a page, now on the right side of every page
  ],
  rewrites: async () => [
    { source: "/index.cgi", destination: "/" },
    { source: `/:page(${PAGES}).cgi`, destination: "/:page" },
    { source: "/earn/:slug([^/.]+).cgi", destination: "/earn/:slug" },
  ],
};

export default nextConfig;
