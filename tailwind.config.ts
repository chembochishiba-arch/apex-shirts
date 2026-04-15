import type { Config } from "tailwindcss"

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        apex: {
          primary: "#2c2c2c",
          secondary: "#3d3d3d",
          accent: "#8b6f47",
          highlight: "#8b6f47",
          light: "#faf8f5",
          cream: "#faf8f5",
          warm: "#f0ebe3",
          border: "#e8e2da",
        },
      },
    },
  },
  plugins: [require("@tailwindcss/forms")],
}
export default config
