import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Noto Sans TC'", "system-ui", "-apple-system", "'PingFang TC'", "'Microsoft JhengHei'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
