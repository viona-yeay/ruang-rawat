<?php

namespace App\Http\Requests\Admin\Concerns;

use App\Enums\TechnicianSpecialty;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

trait NormalizesManagedUserInput
{
    protected function isUpdateRequest(): bool
    {
        return false;
    }

    protected function userIgnoreId(): ?int
    {
        return null;
    }

    /**
     * Normalize email, trimmed strings, empty optional fields, and strict boolean flags.
     *
     * @param  array<string, mixed>  $extraPayload
     */
    protected function normalizeManagedUserFields(array $extraPayload = []): void
    {
        $payload = $extraPayload;

        if (is_string($this->input('name'))) {
            $payload['name'] = trim($this->input('name'));
        }

        if (is_string($this->input('email'))) {
            $payload['email'] = Str::lower(trim($this->input('email')));
        }

        foreach (['identity_number', 'phone'] as $field) {
            if (is_string($this->input($field))) {
                $trimmed = trim($this->input($field));
                $payload[$field] = $trimmed === '' ? null : $trimmed;
            }
        }

        if ($this->input('specialty') === '') {
            $payload['specialty'] = null;
        }

        if ($this->has('is_active')) {
            $rawActive = $this->input('is_active');
            $parsedActive = ($rawActive !== '' && $rawActive !== null)
                ? filter_var($rawActive, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)
                : null;

            if ($parsedActive !== null) {
                $payload['is_active'] = $parsedActive;
            }
        } elseif (! $this->isUpdateRequest()) {
            $payload['is_active'] = true;
        }

        if ($payload !== []) {
            $this->merge($payload);
        }
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    protected function baseUserRules(): array
    {
        $isUpdate = $this->isUpdateRequest();
        $requiredRule = $isUpdate ? ['sometimes', 'required'] : ['required'];
        $optionalFieldPrefix = $isUpdate ? ['sometimes'] : [];

        return [
            'name' => [...$requiredRule, 'string', 'max:255'],
            'email' => [
                ...$requiredRule,
                'string',
                'email',
                'max:255',
                Rule::unique(User::class, 'email')->ignore($this->userIgnoreId()),
            ],
            'identity_number' => [...$optionalFieldPrefix, 'nullable', 'string', 'max:64'],
            'phone' => [...$optionalFieldPrefix, 'nullable', 'string', 'max:32'],
            'password' => [
                $isUpdate ? 'nullable' : 'required',
                'string',
                Password::default(),
                'confirmed',
            ],
            'is_active' => [$isUpdate ? 'sometimes' : 'required', 'boolean'],
        ];
    }

    /**
     * @return array<int, ValidationRule|string>
     */
    protected function technicianSpecialtyRules(bool $required): array
    {
        if (! $required) {
            return ['nullable'];
        }

        return ['required', 'string', Rule::enum(TechnicianSpecialty::class)];
    }

    /**
     * @return array<string, string>
     */
    protected function managedUserMessages(): array
    {
        return [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.string' => 'Nama lengkap harus berupa teks.',
            'name.max' => 'Nama lengkap maksimal 255 karakter.',
            'email.required' => 'Email kampus wajib diisi.',
            'email.string' => 'Email kampus harus berupa teks.',
            'email.email' => 'Format email kampus tidak valid.',
            'email.max' => 'Email kampus maksimal 255 karakter.',
            'email.unique' => 'Email ini sudah terdaftar.',
            'identity_number.string' => 'NIM / NIP harus berupa teks.',
            'identity_number.max' => 'NIM / NIP maksimal 64 karakter.',
            'phone.string' => 'No. HP / WhatsApp harus berupa teks.',
            'phone.max' => 'No. HP / WhatsApp maksimal 32 karakter.',
            'role.required' => 'Peran pengguna wajib dipilih.',
            'role.string' => 'Peran pengguna tidak valid.',
            'role.Illuminate\Validation\Rules\Enum' => 'Peran pengguna tidak valid.',
            'specialty.required' => 'Spesialisasi teknisi wajib dipilih.',
            'specialty.string' => 'Spesialisasi teknisi tidak valid.',
            'specialty.Illuminate\Validation\Rules\Enum' => 'Spesialisasi teknisi tidak valid.',
            'password.required' => 'Kata sandi wajib diisi.',
            'password.string' => 'Kata sandi harus berupa teks.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
            'password.min' => 'Kata sandi minimal :min karakter.',
            'is_active.required' => 'Status aktif akun wajib dipilih.',
            'is_active.boolean' => 'Status aktif akun tidak valid.',
        ];
    }

    /**
     * @return array<string, string>
     */
    protected function managedUserAttributes(): array
    {
        return [
            'name' => 'nama lengkap',
            'email' => 'email kampus',
            'identity_number' => 'NIM / NIP',
            'phone' => 'no. HP / WhatsApp',
            'role' => 'peran pengguna',
            'specialty' => 'spesialisasi teknisi',
            'password' => 'kata sandi',
            'password_confirmation' => 'konfirmasi kata sandi',
            'is_active' => 'status aktif',
        ];
    }
}
