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
            // 适老化字体大小
            fontSize: {
                'senior-sm': ['16px', { lineHeight: '1.6' }],
                'senior-base': ['18px', { lineHeight: '1.8' }],
                'senior-lg': ['20px', { lineHeight: '1.8' }],
                'senior-xl': ['24px', { lineHeight: '1.6' }],
                'senior-2xl': ['28px', { lineHeight: '1.4' }],
            },
            // 触摸目标大小
            spacing: {
                'touch': '48px',
                'touch-lg': '56px',
            },
            // 最小尺寸
            minHeight: {
                'touch': '48px',
                'touch-lg': '56px',
            },
            minWidth: {
                'touch': '48px',
            },
        },
    },
    plugins: [],
}
