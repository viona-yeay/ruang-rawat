<?php

namespace App\Http\Requests\Admin;

use App\Models\Facility;

class UpdateFacilityRequest extends StoreFacilityRequest
{
    public function authorize(): bool
    {
        $facility = $this->route('facility');

        return $facility instanceof Facility && ($this->user()?->can('update', $facility) ?? false);
    }

    protected function facilityIgnoreId(): ?int
    {
        $facility = $this->route('facility');

        return $facility instanceof Facility ? $facility->id : null;
    }

    protected function isUpdateRequest(): bool
    {
        return true;
    }
}
