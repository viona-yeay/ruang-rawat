<?php

namespace App\Http\Controllers\Admin\Concerns;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;

trait DeletesMasterDataSafely
{
    /**
     * Lock the parent record in a transaction, verify no child dependencies exist, and delete safely.
     *
     * @template TModel of Model
     *
     * @param  TModel  $record
     * @param  callable(TModel): bool  $hasDependencies
     */
    protected function deleteRecordSafely(
        Model $record,
        callable $hasDependencies,
        string $dependencyMessage,
        string $successMessage,
    ): RedirectResponse {
        try {
            $deleted = DB::transaction(static function () use ($record, $hasDependencies): bool {
                /** @var TModel|null $lockedRecord */
                $lockedRecord = $record->newQuery()
                    ->whereKey($record->getKey())
                    ->lockForUpdate()
                    ->first();

                if ($lockedRecord === null) {
                    return true;
                }

                if ($hasDependencies($lockedRecord)) {
                    return false;
                }

                $lockedRecord->delete();

                return true;
            });
        } catch (QueryException) {
            return back()->with('error', $dependencyMessage);
        }

        if (! $deleted) {
            return back()->with('error', $dependencyMessage);
        }

        return back()->with('success', $successMessage);
    }
}
