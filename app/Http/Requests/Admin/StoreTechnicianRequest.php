<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Admin\Concerns\NormalizesManagedUserInput;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreTechnicianRequest extends FormRequest
{
    use NormalizesManagedUserInput;

    public function authorize(): bool
    {
        return $this->user()?->can('create', User::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $this->normalizeManagedUserFields();
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $specialtyRules = $this->technicianSpecialtyRules(true);

        if ($this->isUpdateRequest()) {
            array_unshift($specialtyRules, 'sometimes');
        }

        return [
            ...$this->baseUserRules(),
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
}
