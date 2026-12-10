<?php

namespace App\Http\Requests\Admin;

use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Room;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StoreFacilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Facility::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $payload = [];

        if (is_string($this->input('asset_code'))) {
            $payload['asset_code'] = Str::upper(trim($this->input('asset_code')));
        }

        if (is_string($this->input('name'))) {
            $payload['name'] = trim($this->input('name'));
        }

        if ($this->input('default_category_id') === '') {
            $payload['default_category_id'] = null;
        }

        if (is_string($this->input('notes'))) {
            $trimmedNotes = trim($this->input('notes'));
            $payload['notes'] = $trimmedNotes === '' ? null : $trimmedNotes;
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
    public function rules(): array
    {
        return [
            'asset_code' => [
                'required',
                'string',
                'max:50',
                Rule::unique(Facility::class, 'asset_code')->ignore($this->facilityIgnoreId()),
            ],
            'name' => ['required', 'string', 'max:150'],
            'room_id' => ['required', 'integer', Rule::exists(Room::class, 'id')],
            'default_category_id' => ['nullable', 'integer', Rule::exists(DamageCategory::class, 'id')],
            'notes' => ['nullable', 'string'],
            'is_active' => [$this->isUpdateRequest() ? 'sometimes' : 'required', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'asset_code.required' => 'Kode aset fasilitas wajib diisi.',
            'asset_code.string' => 'Kode aset fasilitas harus berupa teks.',
            'asset_code.max' => 'Kode aset fasilitas maksimal 50 karakter.',
            'asset_code.unique' => 'Kode aset fasilitas sudah terdaftar.',
            'name.required' => 'Nama fasilitas wajib diisi.',
            'name.string' => 'Nama fasilitas harus berupa teks.',
            'name.max' => 'Nama fasilitas maksimal 150 karakter.',
            'room_id.required' => 'Ruangan wajib dipilih.',
            'room_id.integer' => 'Ruangan yang dipilih tidak valid.',
            'room_id.exists' => 'Ruangan yang dipilih tidak ditemukan.',
            'default_category_id.integer' => 'Kategori kerusakan default tidak valid.',
            'default_category_id.exists' => 'Kategori kerusakan default tidak ditemukan.',
            'notes.string' => 'Catatan fasilitas harus berupa teks.',
            'is_active.boolean' => 'Status aktif fasilitas tidak valid.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'asset_code' => 'kode aset',
            'name' => 'nama fasilitas',
            'room_id' => 'ruangan',
            'default_category_id' => 'kategori kerusakan default',
            'notes' => 'catatan fasilitas',
            'is_active' => 'status aktif',
        ];
    }

    protected function facilityIgnoreId(): ?int
    {
        return null;
    }

    protected function isUpdateRequest(): bool
    {
        return false;
    }
}
