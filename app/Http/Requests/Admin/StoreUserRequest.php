<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use App\Http\Requests\Admin\Concerns\NormalizesManagedUserInput;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreUserRequest extends FormRequest
{
    use NormalizesManagedUserInput;

    public function authorize(): bool
    {
        return $this->user()?->can('create', User::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $extra = [];

        if ($this->effectiveRoleValue() !== UserRole::Teknisi->value) {
            $extra['specialty'] = null;
        }

        $this->normalizeManagedUserFields($extra);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $isUpdate = $this->isUpdateRequest();
        $effectiveRole = $this->effectiveRoleValue();
        $requiresSpecialty = $effectiveRole === UserRole::Teknisi->value;
        $target = $this->route('user');
        $isExistingTechnician = $isUpdate && $target instanceof User && $target->role === UserRole::Teknisi;

        if ($requiresSpecialty && $isExistingTechnician && ! $this->exists('specialty')) {
            $specialtyRules = ['sometimes', ...$this->technicianSpecialtyRules(true)];
        } else {
            $specialtyRules = $this->technicianSpecialtyRules($requiresSpecialty);
        }

        return [
            ...$this->baseUserRules(),
            'role' => [
                ...($isUpdate ? ['sometimes', 'required'] : ['required']),
                'string',
                Rule::enum(UserRole::class),
            ],
            'specialty' => $specialtyRules,
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->managedUserMessages();
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return $this->managedUserAttributes();
    }

    protected function effectiveRoleValue(): ?string
    {
        if ($this->has('role')) {
            $role = $this->input('role');

            return is_string($role) ? $role : null;
        }

        $target = $this->route('user');

        return $target instanceof User ? $target->role?->value : null;
    }
}
