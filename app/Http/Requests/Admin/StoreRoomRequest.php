<?php

namespace App\Http\Requests\Admin;

use App\Models\Building;
use App\Models\Room;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRoomRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Room::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $payload = [];

        if (is_string($this->input('name'))) {
            $payload['name'] = trim($this->input('name'));
        }

        if (is_string($this->input('floor'))) {
            $payload['floor'] = trim($this->input('floor'));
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
            'building_id' => ['required', 'integer', Rule::exists(Building::class, 'id')],
            'name' => ['required', 'string', 'max:150'],
            'floor' => ['required', 'string', 'max:40'],
            'is_active' => [$this->isUpdateRequest() ? 'sometimes' : 'required', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'building_id.required' => 'Gedung wajib dipilih.',
            'building_id.integer' => 'Gedung yang dipilih tidak valid.',
            'building_id.exists' => 'Gedung yang dipilih tidak ditemukan.',
            'name.required' => 'Nama ruangan wajib diisi.',
            'name.string' => 'Nama ruangan harus berupa teks.',
            'name.max' => 'Nama ruangan maksimal 150 karakter.',
            'floor.required' => 'Lantai ruangan wajib diisi.',
            'floor.string' => 'Lantai ruangan harus berupa teks.',
            'floor.max' => 'Lantai ruangan maksimal 40 karakter.',
            'is_active.boolean' => 'Status aktif ruangan tidak valid.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'building_id' => 'gedung',
            'name' => 'nama ruangan',
            'floor' => 'lantai',
            'is_active' => 'status aktif',
        ];
    }

    protected function isUpdateRequest(): bool
    {
        return false;
    }
}
