import type { Auth, User } from '@/types/auth';
import type { AuthUser, FlashMessages } from '@/types/ruangrawat';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Omit<Auth, 'user'> & {
                user: (User & AuthUser) | null;
            };
            unreadNotificationsCount: number;
            flash: FlashMessages;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
