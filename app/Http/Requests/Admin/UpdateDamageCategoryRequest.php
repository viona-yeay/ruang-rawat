<?php

namespace App\Http\Requests\Admin;

use App\Models\DamageCategory;

class UpdateDamageCategoryRequest extends StoreDamageCategoryRequest
{
    public function authorize(): bool
    {
        $category = $this->route('category');

        return $category instanceof DamageCategory && ($this->user()?->can('update', $category) ?? false);
    }

    protected function categoryIgnoreId(): ?int
    {
        $category = $this->route('category');

        return $category instanceof DamageCategory ? $category->id : null;
    }

    protected function isUpdateRequest(): bool
    {
        return true;
    }
}
