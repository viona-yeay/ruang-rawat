<?php

namespace App\Http\Requests\Reports;

use App\Enums\ReportPriority;
use App\Models\Facility;
use App\Models\Report;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Report::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $payload = [];

        if (is_string($this->input('location_detail'))) {
            $payload['location_detail'] = trim($this->input('location_detail'));
        }

        if (is_string($this->input('description'))) {
            $payload['description'] = trim($this->input('description'));
        }

        if (is_string($this->input('priority'))) {
            $payload['priority'] = trim($this->input('priority'));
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
            'facility_id' => [
                'required',
                'integer',
                Rule::exists('facilities', 'id'),
            ],
            'damage_category_id' => [
                'required',
                'integer',
                Rule::exists('damage_categories', 'id')->where('is_active', true),
            ],
            'location_detail' => ['required', 'string', 'max:255'],
            'priority' => ['required', Rule::enum(ReportPriority::class)],
            'description' => ['required', 'string', 'min:10', 'max:2000'],
            'photos' => ['nullable', 'array', 'max:3'],
            'photos.*' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->has('facility_id')) {
                    return;
                }

                $facilityId = (int) $this->input('facility_id');

                if (! Facility::query()->activeHierarchy()->whereKey($facilityId)->exists()) {
                    $validator->errors()->add(
                        'facility_id',
                        'Fasilitas atau lokasi gedung/ruangannya sedang nonaktif.',
                    );
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'facility_id.required' => 'Fasilitas wajib dipilih.',
            'facility_id.integer' => 'Fasilitas yang dipilih tidak valid.',
            'facility_id.exists' => 'Fasilitas yang dipilih tidak ditemukan atau sedang nonaktif.',
            'damage_category_id.required' => 'Kategori kerusakan wajib dipilih.',
            'damage_category_id.integer' => 'Kategori kerusakan yang dipilih tidak valid.',
            'damage_category_id.exists' => 'Kategori kerusakan yang dipilih tidak ditemukan atau sedang nonaktif.',
            'location_detail.required' => 'Detail lokasi wajib diisi.',
            'location_detail.string' => 'Detail lokasi harus berupa teks.',
            'location_detail.max' => 'Detail lokasi maksimal 255 karakter.',
            'priority.required' => 'Prioritas laporan wajib dipilih.',
            'priority.enum' => 'Prioritas laporan yang dipilih tidak valid.',
            'description.required' => 'Deskripsi kerusakan wajib diisi.',
            'description.string' => 'Deskripsi kerusakan harus berupa teks.',
            'description.min' => 'Deskripsi kerusakan minimal 10 karakter.',
            'description.max' => 'Deskripsi kerusakan maksimal 2000 karakter.',
            'photos.array' => 'Lampiran foto harus berupa daftar berkas.',
            'photos.max' => 'Maksimal 3 foto kerusakan yang dapat diunggah.',
            'photos.*.required' => 'Berkas foto tidak boleh kosong.',
            'photos.*.image' => 'Setiap lampiran harus berupa berkas gambar yang valid.',
            'photos.*.mimes' => 'Format foto harus JPG, JPEG, PNG, atau WEBP.',
            'photos.*.max' => 'Ukuran setiap foto maksimal 5 MB.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'facility_id' => 'fasilitas',
            'damage_category_id' => 'kategori kerusakan',
            'location_detail' => 'detail lokasi',
            'priority' => 'prioritas',
            'description' => 'deskripsi kerusakan',
            'photos' => 'foto kerusakan',
            'photos.*' => 'foto kerusakan',
        ];
    }
}
