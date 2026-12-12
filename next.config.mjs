/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["mongoose"],
  images: {
    remotePatterns: ["img.clerk.com", "images.clerk.dev", "avatars.githubusercontent.com",
      "lh3.googleusercontent.com", "flagsapi.com"].map((hostname) => ({
      protocol: "https", hostname, port: "",
    })),
  },
};

export default nextConfig;
