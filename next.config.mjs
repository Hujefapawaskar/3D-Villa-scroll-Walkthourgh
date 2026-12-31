/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // the WebGPU stage is a singleton; double-mounting it only doubles start-up cost
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  turbopack: { root: import.meta.dirname },
  async headers() {
    return [
      {
        source: "/:folder(textures|models|stills|panoramas)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
    ];
  },
};
export default nextConfig;
