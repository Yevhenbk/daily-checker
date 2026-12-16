import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The local-only database ships its own WebAssembly; leave it unbundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Invoice photos are sent to the server: about 0.5 MB each once shrunk.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default nextConfig;
