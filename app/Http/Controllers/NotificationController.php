<?php

namespace App\Http\Controllers;

use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive(), 403);

        $tz = (string) config('app.timezone', 'Asia/Jakarta');
        $filter = $request->string('filter')->toString() === 'unread' ? 'unread' : 'all';

        $query = $filter === 'unread'
            ? $user->unreadNotifications()
            : $user->notifications();

        $notifications = $query
            ->orderByDesc('created_at')
            ->paginate(15)
            ->withQueryString()
            ->through(function (DatabaseNotification $notification) use ($tz): array {
                $data = $notification->data;
                $createdAt = $notification->created_at;
                $createdAtLabel = null;
                $createdAtHuman = null;

                if ($createdAt instanceof CarbonInterface) {
                    $localized = $createdAt->copy()->timezone($tz)->locale('id');

                    if ($localized instanceof CarbonInterface) {
                        $createdAtLabel = $localized->translatedFormat('d M Y, H:i');
                        $createdAtHuman = $localized->diffForHumans();
                    }
                }

                return [
                    'id' => (string) $notification->id,
                    'title' => (string) ($data['title'] ?? 'Pembaruan Laporan'),
                    'message' => (string) ($data['message'] ?? ''),
                    'report_id' => isset($data['report_id']) ? (int) $data['report_id'] : null,
                    'report_code' => isset($data['report_code']) ? (string) $data['report_code'] : null,
                    'action' => isset($data['action']) ? (string) $data['action'] : null,
                    'status' => isset($data['status']) ? (string) $data['status'] : null,
                    'url' => (string) ($data['url'] ?? '/reports'),
                    'is_read' => $notification->read_at !== null,
                    'read_at' => $notification->read_at?->toIso8601String(),
                    'created_at_label' => $createdAtLabel,
                    'created_at_human' => $createdAtHuman,
                ];
            });

        return Inertia::render('notifications/index', [
            'notifications' => $notifications,
            'filter' => $filter,
            'counts' => [
                'all' => $user->notifications()->count(),
                'unread' => $user->unreadNotifications()->count(),
            ],
        ]);
    }

    public function markRead(Request $request, string $id): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive(), 403);

        /** @var DatabaseNotification $notification */
        $notification = $user->notifications()->whereKey($id)->firstOrFail();

        if ($notification->read_at === null) {
            $notification->markAsRead();
        }

        return back();
    }

    public function markAllRead(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isActive(), 403);

        $user->unreadNotifications()->update([
            'read_at' => now(),
        ]);

        return back()->with('success', 'Semua notifikasi ditandai telah dibaca.');
    }
}
