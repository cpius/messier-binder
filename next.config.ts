import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The trace picks up sharp's native binding but not the libvips shared
  // library it links against, so the function failed to load sharp at all
  // ("libvips-cpp.so... cannot open shared object file") and every request
  // to the route returned 500. The wildcard covers the Linux package on
  // Vercel and the macOS one locally.
  outputFileTracingIncludes: {
    "/api/images": ["./node_modules/@img/sharp-libvips-*/lib/**/*"],
  },
};

export default nextConfig;
