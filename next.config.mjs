/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    "/*": ["./content/posts/**/*.md"],
  },
};

export default nextConfig;
