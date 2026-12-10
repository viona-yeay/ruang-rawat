<?php

namespace App\Http\Requests\Admin;

use App\Models\DamageCategory;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StoreDamageCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', DamageCategory::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $payload = [];
        $name = is_string($this->input('name')) ? trim($this->input('name')) : null;

        if ($name !== null) {
            $payload['name'] = $name;
        }

        $rawSlug = $this->input('slug');
        if (is_string($rawSlug) && trim($rawSlug) !== '') {
            $payload['slug'] = Str::lower(trim($rawSlug));
        } elseif ((! $this->isUpdateRequest() || $this->has('slug')) && $name !== null && $name !== '') {
            $payload['slug'] = Str::slug($name);
        }

        if (is_string($this->input('icon'))) {
            $payload['icon'] = trim($this->input('icon'));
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
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique(DamageCategory::class, 'name')->ignore($this->categoryIgnoreId()),
            ],
            'slug' => [
                $this->isUpdateRequest() ? 'sometimes' : 'required',
                'string',
                'max:100',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique(DamageCategory::class, 'slug')->ignore($this->categoryIgnoreId()),
            ],
            'icon' => ['required', 'string', 'max:60'],
            'is_active' => [$this->isUpdateRequest() ? 'sometimes' : 'required', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama kategori wajib diisi.',
            'name.string' => 'Nama kategori harus berupa teks.',
            'name.max' => 'Nama kategori maksimal 100 karakter.',
            'name.unique' => 'Nama kategori sudah terdaftar.',
            'slug.required' => 'Slug kategori wajib diisi.',
            'slug.string' => 'Slug kategori harus berupa teks.',
            'slug.max' => 'Slug kategori maksimal 100 karakter.',
            'slug.regex' => 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.',
            'slug.unique' => 'Slug kategori sudah digunakan.',
            'icon.required' => 'Ikon kategori wajib dipilih.',
            'icon.string' => 'Nama ikon harus berupa teks.',
            'icon.max' => 'Nama ikon maksimal 60 karakter.',
            'is_active.boolean' => 'Status aktif kategori tidak valid.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => 'nama kategori',
            'slug' => 'slug kategori',
            'icon' => 'ikon kategori',
            'is_active' => 'status aktif',
        ];
    }

    protected function categoryIgnoreId(): ?int
    {
        return null;
    }

    protected function isUpdateRequest(): bool
    {
        return false;
    }
}
