import { configureEcho, echo, echoIsConfigured } from '@laravel/echo-react';
import type Echo from 'laravel-echo';
import type { ConnectionStatus } from 'laravel-echo';
import { useSyncExternalStore } from 'react';

export type EchoConnectionState = 'connected' | 'connecting' | 'disconnected';

function getReverbConfig() {
    const key = import.meta.env.VITE_REVERB_APP_KEY?.trim() ?? '';
    const host =
        import.meta.env.VITE_REVERB_HOST?.trim() ||
        (typeof window !== 'undefined'
            ? window.location.hostname
            : 'localhost');
    const port = Number(import.meta.env.VITE_REVERB_PORT || 8080);
    const scheme = (import.meta.env.VITE_REVERB_SCHEME || 'http').toLowerCase();

    return { key, host, port, scheme };
}

export function ensureEchoConfigured(): boolean {
    const { key, host, port, scheme } = getReverbConfig();

    if (key === '') {
        return false;
    }

    if (!echoIsConfigured()) {
        configureEcho({
            broadcaster: 'reverb',
            key,
            wsHost: host,
            wsPort: port,
            wssPort: port,
            forceTLS: scheme === 'https',
            enabledTransports: ['ws', 'wss'],
        });
    }

    return true;
}

export function getEcho(): Echo<'reverb'> | null {
    if (typeof window === 'undefined') {
        return null;
    }

    if (!ensureEchoConfigured()) {
        return null;
    }

    try {
        return echo<'reverb'>();
    } catch {
        return null;
    }
}

function mapConnectionStatus(status: ConnectionStatus): EchoConnectionState {
    if (status === 'connected') {
        return 'connected';
    }

    if (status === 'connecting' || status === 'reconnecting') {
        return 'connecting';
    }

    return 'disconnected';
}

function getEchoConnectionSnapshot(): EchoConnectionState {
    const instance = getEcho();

    return instance
        ? mapConnectionStatus(instance.connectionStatus())
        : 'disconnected';
}

function getEchoServerSnapshot(): EchoConnectionState {
    return 'disconnected';
}

function subscribeToEchoConnection(onStoreChange: () => void): () => void {
    const instance = getEcho();

    if (!instance) {
        return () => {};
    }

    return instance.connector.onConnectionChange(() => {
        onStoreChange();
    });
}

export function useEchoConnectionState(): EchoConnectionState {
    return useSyncExternalStore(
        subscribeToEchoConnection,
        getEchoConnectionSnapshot,
        getEchoServerSnapshot,
    );
}
