import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
            manifest: {
                name: 'Redukt',
                short_name: 'Redukt',
                description:
                    'Rezepte aus Reels, Videos und Websites reduzieren, planen, einkaufen und kochen.',
                lang: 'de',
                theme_color: '#0e0f0c',
                background_color: '#0e0f0c',
                display: 'standalone',
                start_url: '/',
                // Android: Redukt erscheint im Teilen-Menü → landet als ?url=/?text= auf der Startseite
                share_target: {
                    action: '/',
                    method: 'GET',
                    params: { title: 'title', text: 'text', url: 'url' },
                },
                icons: [
                    { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
                    { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
                    { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
                    { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
                ],
            },
        }),
    ],
    server: {
        proxy: {
            '/api': 'http://localhost:3000',
        },
    },
});
