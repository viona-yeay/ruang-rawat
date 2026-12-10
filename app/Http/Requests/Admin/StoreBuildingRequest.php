<?php

namespace App\Http\Requests\Admin;

use App\Models\Building;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StoreBuildingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Building::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $payload = [];

        if (is_string($this->input('code'))) {
            $payload['code'] = Str::upper(trim($this->input('code')));
        }

        if (is_string($this->input('name'))) {
            $payload['name'] = trim($this->input('name'));
        }

        if (is_string($this->input('description'))) {
            $trimmedDescription = trim($this->input('description'));
            $payload['description'] = $trimmedDescription === '' ? null : $trimmedDescription;
        }

        if ($this->input('floors_count') === '') {
            $payload['floors_count'] = null;
        }

        if ($this->has('is_active')) {
            $payload['is_active'] = $this->boolean('is_active');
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
    public function rules(): array
    {
        return [
            'code' => [
                'required',
                'string',
                'max:32',
                Rule::unique(Building::class, 'code')->ignore($this->buildingIgnoreId()),
            ],
            'name' => ['required', 'string', 'max:150'],
            'floors_count' => ['nullable', 'integer', 'min:1', 'max:100'],
            'description' => ['nullable', 'string'],
            'is_active' => [$this->isUpdateRequest() ? 'sometimes' : 'required', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code.required' => 'Kode gedung wajib diisi.',
            'code.string' => 'Kode gedung harus berupa teks.',
            'code.max' => 'Kode gedung maksimal 32 karakter.',
            'code.unique' => 'Kode gedung sudah terdaftar.',
            'name.required' => 'Nama gedung wajib diisi.',
            'name.string' => 'Nama gedung harus berupa teks.',
            'name.max' => 'Nama gedung maksimal 150 karakter.',
            'floors_count.integer' => 'Jumlah lantai harus berupa angka bulat.',
            'floors_count.min' => 'Jumlah lantai minimal 1.',
            'floors_count.max' => 'Jumlah lantai maksimal 100.',
            'description.string' => 'Deskripsi gedung harus berupa teks.',
            'is_active.boolean' => 'Status aktif gedung tidak valid.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'code' => 'kode gedung',
            'name' => 'nama gedung',
            'floors_count' => 'jumlah lantai',
            'description' => 'deskripsi',
            'is_active' => 'status aktif',
        ];
    }

    protected function buildingIgnoreId(): ?int
    {
        return null;
    }

    protected function isUpdateRequest(): bool
    {
        return false;
    }
}
