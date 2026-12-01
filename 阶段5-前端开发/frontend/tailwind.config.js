/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#234F2D',
                    light: '#3E7249',
                    dark: '#16351D',
                },
                secondary: '#84A968',
                accent: {
                    DEFAULT: '#C49152',
                    light: '#E6C79C',
                    dark: '#9B6C33',
                },
                bg: {
                    DEFAULT: '#FAF7F0',
                    soft: '#F1ECE1',
                },
                ink: {
                    DEFAULT: '#1B241E',
                    muted: '#5A655D',
                },
                surface: '#FFFFFF',
            },
            fontFamily: {
                sans: ['Inter', 'PingFang SC', 'Microsoft YaHei', 'system-ui', 'sans-serif'],
                serif: ['Noto Serif SC', 'Source Han Serif SC', 'STSong', 'serif'],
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
