import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@predictra/shared", "@predictra/sdk"],
};

export default nextConfig;
