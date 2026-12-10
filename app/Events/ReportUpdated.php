<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ReportUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * @param  list<int>  $recipientUserIds
     */
    public function __construct(
        public readonly int $reportId,
        public readonly string $reportCode,
        public readonly string $action,
        public readonly string $status,
        public readonly string $statusLabel,
        public readonly ?string $assignedTechnicianName,
        public readonly bool $isInvalidFlagged,
        public readonly string $message,
        public readonly array $recipientUserIds,
        public readonly string $occurredAt,
    ) {}

    /**
     * Get the channels the event should broadcast on.
     *
     * @return list<Channel>
     */
    public function broadcastOn(): array
    {
        $channels = [
            new PrivateChannel("report.{$this->reportId}"),
            new PrivateChannel('admin.reports'),
        ];

        $uniqueUserIds = array_values(array_unique(array_filter(
            $this->recipientUserIds,
            static fn (int $userId): bool => $userId > 0,
        )));

        foreach ($uniqueUserIds as $userId) {
            $channels[] = new PrivateChannel("App.Models.User.{$userId}");
        }

        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'report.updated';
    }

    /**
     * Get the zero-PII data payload to broadcast.
     *
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'report_id' => $this->reportId,
            'report_code' => $this->reportCode,
            'action' => $this->action,
            'status' => $this->status,
            'status_label' => $this->statusLabel,
            'assigned_technician_name' => $this->assignedTechnicianName,
            'is_invalid_flagged' => $this->isInvalidFlagged,
            'message' => $this->message,
            'occurred_at' => $this->occurredAt,
        ];
    }
}
