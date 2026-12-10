<?php

namespace App\Http\Middleware;

use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user instanceof User ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role?->value,
                    'role_label' => $user->role?->label(),
                    'identity_number' => $user->identity_number,
                    'phone' => $user->phone,
                    'specialty' => $user->specialty?->value,
                    'specialty_label' => $user->specialty?->label(),
                    'avatar_url' => $user->avatarUrl(),
                    'is_active' => $user->isActive(),
                ] : null,
            ],
            'unreadNotificationsCount' => fn (): int => $request->user() instanceof User
                ? $request->user()->unreadNotifications()->count()
                : 0,
            'recentNotifications' => function () use ($request): array {
                $authUser = $request->user();

                if (! $authUser instanceof User) {
                    return [];
                }

                $tz = (string) config('app.timezone', 'Asia/Jakarta');

                return $authUser->notifications()
                    ->orderByDesc('created_at')
                    ->limit(6)
                    ->get()
                    ->map(static function (DatabaseNotification $notification) use ($tz): array {
                        $data = $notification->data;
                        $createdAt = $notification->created_at;
                        $createdAtHuman = null;

                        if ($createdAt instanceof CarbonInterface) {
                            $localized = $createdAt->copy()->timezone($tz)->locale('id');

                            if ($localized instanceof CarbonInterface) {
                                $createdAtHuman = $localized->diffForHumans();
                            }
                        }

                        return [
                            'id' => (string) $notification->id,
                            'title' => (string) ($data['title'] ?? 'Pembaruan Laporan'),
                            'message' => (string) ($data['message'] ?? ''),
                            'url' => (string) ($data['url'] ?? '/reports'),
                            'is_read' => $notification->read_at !== null,
                            'created_at_human' => $createdAtHuman,
                        ];
                    })
                    ->values()
                    ->all();
            },
            'flash' => [
                'success' => fn () => $request->hasSession() ? $request->session()->get('success') : null,
                'error' => fn () => $request->hasSession() ? $request->session()->get('error') : null,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
