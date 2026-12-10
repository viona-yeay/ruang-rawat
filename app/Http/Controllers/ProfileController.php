<?php

namespace App\Http\Controllers;

use App\Http\Requests\Profile\UpdatePasswordRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        return Inertia::render('profile/edit', [
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]);
    }

    public function update(UpdateProfileRequest $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        /** @var array<string, mixed> $validated */
        $validated = $request->validated();

        $user->name = (string) $validated['name'];

        if (array_key_exists('identity_number', $validated)) {
            $user->identity_number = is_string($validated['identity_number'])
                ? $validated['identity_number']
                : null;
        }

        if (array_key_exists('phone', $validated)) {
            $user->phone = is_string($validated['phone'])
                ? $validated['phone']
                : null;
        }

        if ($request->hasFile('avatar')) {
            $avatarFile = $request->file('avatar');

            if ($avatarFile instanceof UploadedFile) {
                $oldAvatarPath = $user->avatar_path;
                $newAvatarPath = $avatarFile->store('avatars', 'public');

                if (is_string($newAvatarPath) && $newAvatarPath !== '') {
                    $user->avatar_path = $newAvatarPath;

                    if (
                        is_string($oldAvatarPath)
                        && $oldAvatarPath !== ''
                        && $oldAvatarPath !== $newAvatarPath
                        && Storage::disk('public')->exists($oldAvatarPath)
                    ) {
                        Storage::disk('public')->delete($oldAvatarPath);
                    }
                }
            }
        }

        $user->save();

        return redirect()
            ->route('profile.edit')
            ->with('success', 'Profil berhasil diperbarui.');
    }

    public function destroyAvatar(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        $oldAvatarPath = $user->avatar_path;

        if (
            is_string($oldAvatarPath)
            && $oldAvatarPath !== ''
            && Storage::disk('public')->exists($oldAvatarPath)
        ) {
            Storage::disk('public')->delete($oldAvatarPath);
        }

        $user->forceFill([
            'avatar_path' => null,
        ])->save();

        return redirect()
            ->route('profile.edit')
            ->with('success', 'Foto profil berhasil dihapus.');
    }

    public function updatePassword(UpdatePasswordRequest $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        $password = $request->validated('password');
        abort_unless(is_string($password), 422);

        $user->forceFill([
            'password' => $password,
        ])->save();

        return redirect()
            ->route('profile.edit')
            ->with('success', 'Kata sandi berhasil diperbarui.');
    }
}
