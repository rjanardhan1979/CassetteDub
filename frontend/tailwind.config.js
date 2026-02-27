/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0f0f0f',
        surface: '#1a1a1a',
        border: '#2a2a2a',
        accent: {
          DEFAULT: '#8b5cf6',
          hover: '#a78bfa',
        },
        text: {
          primary: '#ffffff',
          secondary: '#a0a0a0',
        },
        success: '#22c55e',
      },
    },
  },
  plugins: [],
}
