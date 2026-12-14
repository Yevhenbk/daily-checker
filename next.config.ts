import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The local-only database ships its own WebAssembly; leave it unbundled.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
