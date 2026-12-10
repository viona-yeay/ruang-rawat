<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, mixed>  $input
     */
    public function create(array $input): User
    {
        if (isset($input['email']) && is_string($input['email'])) {
            $input['email'] = Str::lower(trim($input['email']));
        }

        $validated = Validator::make(
            $input,
            [
                ...$this->profileRules(),
                'identity_number' => ['nullable', 'string', 'max:64'],
                'phone' => ['nullable', 'string', 'max:32'],
                'password' => $this->passwordRules(),
            ],
            [
                'name.required' => 'Nama lengkap wajib diisi.',
                'name.max' => 'Nama lengkap maksimal 255 karakter.',
                'email.required' => 'Email kampus wajib diisi.',
                'email.email' => 'Format email kampus tidak valid.',
                'email.unique' => 'Email kampus ini sudah terdaftar.',
                'identity_number.max' => 'NIM / NIP maksimal 64 karakter.',
                'phone.max' => 'No. HP / WhatsApp maksimal 32 karakter.',
                'password.required' => 'Kata sandi wajib diisi.',
                'password.string' => 'Kata sandi harus berupa teks.',
                'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
                'password.min' => 'Kata sandi minimal :min karakter.',
            ],
            [
                'name' => 'nama lengkap',
                'email' => 'email kampus',
                'identity_number' => 'NIM / NIP',
                'phone' => 'no. HP / WhatsApp',
                'password' => 'kata sandi',
                'password_confirmation' => 'konfirmasi kata sandi',
            ],
        )->validate();

        $email = is_string($validated['email'])
            ? Str::lower(trim($validated['email']))
            : $validated['email'];

        return User::create([
            'name' => $validated['name'],
            'email' => $email,
            'identity_number' => $validated['identity_number'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'password' => $validated['password'],
            'role' => UserRole::Pelapor,
            'is_active' => true,
        ]);
    }
}
