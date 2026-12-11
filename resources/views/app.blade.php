@php
    $componentName = (string) ($page['component'] ?? '');
    $isRuangRawatPage = str_starts_with($componentName, 'dashboard/')
        || str_starts_with($componentName, 'profile/')
        || str_starts_with($componentName, 'admin/')
        || str_starts_with($componentName, 'facilities/')
        || str_starts_with($componentName, 'reports/')
        || str_starts_with($componentName, 'technician/')
        || str_starts_with($componentName, 'notifications/')
        || in_array($componentName, [
            'auth/login',
            'auth/register',
            'auth/forgot-password',
            'auth/reset-password',
        ], true);
@endphp
<!DOCTYPE html>
<html lang="id" @class(['dark' => ! $isRuangRawatPage && ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        @if (! $isRuangRawatPage)
            {{-- Inline script to detect system dark mode preference on legacy starter pages --}}
            <script>
                (function() {
                    const appearance = '{{ $appearance ?? "system" }}';

                    if (appearance === 'system') {
                        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                        if (prefersDark) {
                            document.documentElement.classList.add('dark');
                        }
                    }
                })();
            </script>

            <style>
                html {
                    background-color: oklch(1 0 0);
                }

                html.dark {
                    background-color: oklch(0.145 0 0);
                }
            </style>
        @else
            <style>
                html {
                    background-color: #f3f6f7;
                    color-scheme: light;
                }
            </style>
        @endif

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">
        <link rel="manifest" href="/site.webmanifest">
        <meta name="theme-color" content="#183842">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'RuangRawat') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
