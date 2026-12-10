<?php

namespace App\Http\Requests\Admin;

use App\Models\User;

class UpdateTechnicianRequest extends StoreTechnicianRequest
{
    public function authorize(): bool
    {
        $target = $this->route('user');

        return $target instanceof User && ($this->user()?->can('update', $target) ?? false);
    }

    protected function userIgnoreId(): ?int
    {
        $target = $this->route('user');

        return $target instanceof User ? $target->id : null;
    }

    protected function isUpdateRequest(): bool
    {
        return true;
    }
}
