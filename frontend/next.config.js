/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@mlc-ai/web-llm"],
  webpack: (config, { isServer }) => {
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
    };
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        module: false,
        perf_hooks: false,
      };
    }
    return config;
  },
};

// Portable Windows build only. `npm run dev` does not set this.
if (process.env.WEBDELTA_STATIC_EXPORT === "1") {
  nextConfig.output = "export";
}

export default nextConfig;

