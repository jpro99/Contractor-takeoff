import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "pdfjs-dist", "@prisma/adapter-pg", "@prisma/client"],
};

export default nextConfig;
