/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#2C5F2D',
                    light: '#4A7C4B',
                },
                secondary: '#97BC62',
                accent: '#D4A373',
                bg: {
                    DEFAULT: '#FDFCF5',
                    soft: '#F2F0E6',
                },
                surface: '#FFFFFF',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                serif: ['Noto Serif SC', 'serif'],
            },
        },
    },
    plugins: [],
}
