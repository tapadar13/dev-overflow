/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["mongoose"],
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    }];
  },
  images: {
    remotePatterns: ["img.clerk.com", "images.clerk.dev", "avatars.githubusercontent.com",
      "lh3.googleusercontent.com", "flagsapi.com"].map((hostname) => ({
      protocol: "https", hostname, port: "",
    })),
  },
};

export default nextConfig;
