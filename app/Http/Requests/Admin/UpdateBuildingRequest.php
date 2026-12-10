<?php

namespace App\Http\Requests\Admin;

use App\Models\Building;

class UpdateBuildingRequest extends StoreBuildingRequest
{
    public function authorize(): bool
    {
        $building = $this->route('building');

        return $building instanceof Building && ($this->user()?->can('update', $building) ?? false);
    }

    protected function buildingIgnoreId(): ?int
    {
        $building = $this->route('building');

        return $building instanceof Building ? $building->id : null;
    }

    protected function isUpdateRequest(): bool
    {
        return true;
    }
}
