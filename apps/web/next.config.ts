import "@venus/env/web";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	experimental: {
		optimizePackageImports: ["lucide-react"],
	},
	images: {
		remotePatterns: [
			{
				hostname: "avatars.githubusercontent.com",
				protocol: "https",
			},
		],
	},
	reactCompiler: true,
	typedRoutes: true,
};

export default nextConfig;
