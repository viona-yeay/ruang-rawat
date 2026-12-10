import { createInertiaApp, router } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { ensureEchoConfigured } from '@/lib/echo';

ensureEchoConfigured();

const appName = import.meta.env.VITE_APP_NAME || 'RuangRawat';

function isRuangRawatComponent(name: string): boolean {
    return name.startsWith('dashboard/') || name.startsWith('profile/');
}

function applyLightModeForRuangRawat(): void {
    if (typeof document === 'undefined') {
        return;
    }

    document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = 'light';
}

function getInitialComponentName(): string {
    if (typeof document === 'undefined') {
        return '';
    }

    try {
        const rawPage = document
            .getElementById('app')
            ?.getAttribute('data-page');

        if (!rawPage) {
            return '';
        }

        const parsed = JSON.parse(rawPage) as { component?: unknown };

        return typeof parsed.component === 'string' ? parsed.component : '';
    } catch {
        return '';
    }
}

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case isRuangRawatComponent(name):
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#17878f',
    },
});

if (isRuangRawatComponent(getInitialComponentName())) {
    applyLightModeForRuangRawat();
} else {
    initializeTheme();
}

if (typeof window !== 'undefined') {
    router.on('navigate', (event) => {
        const component = event.detail.page.component;

        if (isRuangRawatComponent(component)) {
            applyLightModeForRuangRawat();
        } else {
            initializeTheme();
        }
    });
}
