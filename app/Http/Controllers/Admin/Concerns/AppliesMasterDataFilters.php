<?php

namespace App\Http\Controllers\Admin\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

trait AppliesMasterDataFilters
{
    protected function normalizeSearchQuery(Request $request): string
    {
        return trim($request->string('q')->toString());
    }

    protected function normalizeStatusFilter(Request $request): string
    {
        $status = $request->string('status')->toString();

        return in_array($status, ['active', 'inactive'], true) ? $status : 'all';
    }

    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @return Builder<TModel>
     */
    protected function applyStatusFilter(Builder $query, string $status): Builder
    {
        return match ($status) {
            'active' => $query->where('is_active', true),
            'inactive' => $query->where('is_active', false),
            default => $query,
        };
    }

    protected function escapeLikePattern(string $term): string
    {
        return '%'.addcslashes($term, '%_\\').'%';
    }
}
