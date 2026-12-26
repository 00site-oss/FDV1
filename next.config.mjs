/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // the chat used to be a page; it is now on the right side of every page
  redirects: async () => [{ source: "/chat", destination: "/home", permanent: false }],
};

export default nextConfig;
