<?php

namespace App\Http\Requests\Admin;

use App\Models\Room;

class UpdateRoomRequest extends StoreRoomRequest
{
    public function authorize(): bool
    {
        $room = $this->route('room');

        return $room instanceof Room && ($this->user()?->can('update', $room) ?? false);
    }

    protected function isUpdateRequest(): bool
    {
        return true;
    }
}
