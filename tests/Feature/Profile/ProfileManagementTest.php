<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guest auth pages render with null auth user', function () {
    $this->get('/login')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('auth.user', null)
            ->has('canResetPassword')
        );

    $this->get('/register')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/register')
            ->where('auth.user', null)
            ->has('passwordRules')
        );

    $this->get('/forgot-password')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/forgot-password')
            ->where('auth.user', null)
        );

    $this->get('/reset-password/sample-reset-token?email=pelapor@kampus.test')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/reset-password')
            ->where('auth.user', null)
            ->where('token', 'sample-reset-token')
            ->where('email', 'pelapor@kampus.test')
            ->has('passwordRules')
        );
});

test('authenticated user can update profile, upload valid avatar, and reject oversized or non-image avatars', function () {
    Storage::fake('public');
    $user = User::factory()->pelapor()->create();

    $this->actingAs($user)->get('/profile')
        ->assertOk()
        ->assertDontSee('prefers-color-scheme: dark', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('profile/edit')
            ->where('auth.user.role_label', 'Pelapor')
            ->where('auth.user.avatar_url', null)
            ->has('passwordRules')
        );

    $this->actingAs($user)->patch('/profile', [
        'name' => 'Andi Updated',
        'identity_number' => '2401999',
        'phone' => '081999888777',
        'avatar' => UploadedFile::fake()->image('avatar.png', 256, 256),
    ])->assertRedirect('/profile')
        ->assertSessionHas('success', 'Profil berhasil diperbarui.');

    $user->refresh();
    expect($user->name)->toBe('Andi Updated');
    expect($user->identity_number)->toBe('2401999');
    expect($user->phone)->toBe('081999888777');
    expect($user->avatar_path)->not->toBeNull();
    Storage::disk('public')->assertExists($user->avatar_path);

    $this->actingAs($user)->get('/profile')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user.avatar_url', $user->avatarUrl())
        );

    $this->actingAs($user)->patch('/profile', [
        'name' => 'Andi Updated',
        'avatar' => UploadedFile::fake()->create('doc.pdf', 100, 'application/pdf'),
    ])->assertSessionHasErrors('avatar');

    $this->actingAs($user)->patch('/profile', [
        'name' => 'Andi Updated',
        'avatar' => UploadedFile::fake()->image('huge.jpg')->size(6000),
    ])->assertSessionHasErrors('avatar');

    $oldPath = $user->avatar_path;
    $this->actingAs($user)->delete('/profile/avatar')
        ->assertRedirect('/profile')
        ->assertSessionHas('success', 'Foto profil berhasil dihapus.');
    expect($user->fresh()->avatar_path)->toBeNull();
    Storage::disk('public')->assertMissing($oldPath);
});

test('user can update password only with valid current password', function () {
    $user = User::factory()->pelapor()->create(['password' => 'OldPass123!']);

    $this->actingAs($user)->put('/profile/password', [
        'current_password' => 'WrongPass!',
        'password' => 'NewPass123!',
        'password_confirmation' => 'NewPass123!',
    ])->assertSessionHasErrors('current_password');

    $this->actingAs($user)->put('/profile/password', [
        'current_password' => 'OldPass123!',
        'password' => 'NewPass123!',
        'password_confirmation' => 'NewPass123!',
    ])->assertRedirect('/profile');

    expect(Hash::check('NewPass123!', $user->fresh()->password))->toBeTrue();
});

test('replacing avatar via spoofed post deletes old avatar and guests cannot access profile routes', function () {
    Storage::fake('public');

    $this->get('/profile')->assertRedirect('/login');
    $this->patch('/profile', ['name' => 'Guest'])->assertRedirect('/login');
    $this->delete('/profile/avatar')->assertRedirect('/login');
    $this->put('/profile/password', [
        'current_password' => 'secret',
        'password' => 'NewPass123!',
        'password_confirmation' => 'NewPass123!',
    ])->assertRedirect('/login');

    $user = User::factory()->teknisi()->create();

    $this->actingAs($user)->post('/profile', [
        '_method' => 'patch',
        'name' => 'Budi Teknisi',
        'identity_number' => 'NIP-9988',
        'phone' => '08123450000',
        'avatar' => UploadedFile::fake()->image('first.jpg', 200, 200),
    ])->assertRedirect('/profile');

    $firstPath = $user->fresh()->avatar_path;
    expect($firstPath)->not->toBeNull();
    Storage::disk('public')->assertExists($firstPath);

    $this->actingAs($user)->post('/profile', [
        '_method' => 'patch',
        'name' => 'Budi Teknisi',
        'identity_number' => 'NIP-9988',
        'phone' => '08123450000',
        'avatar' => UploadedFile::fake()->image('second.webp', 200, 200),
    ])->assertRedirect('/profile');

    $secondPath = $user->fresh()->avatar_path;
    expect($secondPath)->not->toBeNull()->not->toBe($firstPath);
    Storage::disk('public')->assertMissing($firstPath);
    Storage::disk('public')->assertExists($secondPath);
});

test('indonesian validation translations cover password complexity rules and pages expose passwordRules prop', function () {
    $digitsOnlyValidator = Validator::make(
        ['password' => '123456789012'],
        ['password' => [Password::min(12)->mixedCase()->letters()->numbers()->symbols()]],
    );

    expect($digitsOnlyValidator->fails())->toBeTrue();
    $digitErrors = $digitsOnlyValidator->errors()->get('password');
    expect($digitErrors)->toContain('Kata sandi harus mengandung minimal satu huruf.');
    expect($digitErrors)->toContain('Kata sandi harus mengandung minimal satu huruf besar dan satu huruf kecil.');
    expect($digitErrors)->toContain('Kata sandi harus mengandung minimal satu simbol.');

    $lowercaseOnlyValidator = Validator::make(
        ['password' => 'abcdefghijkl'],
        ['password' => [Password::min(12)->mixedCase()->letters()->numbers()->symbols()]],
    );

    expect($lowercaseOnlyValidator->fails())->toBeTrue();
    $lowerErrors = $lowercaseOnlyValidator->errors()->get('password');
    expect($lowerErrors)->toContain('Kata sandi harus mengandung minimal satu angka.');

    expect(__('validation.password.uncompromised', ['attribute' => 'kata sandi']))
        ->toBe('Kata sandi yang dimasukkan pernah muncul dalam kebocoran data. Silakan pilih kata sandi yang berbeda.');

    $user = User::factory()->pelapor()->create();

    try {
        Password::defaults(fn () => Password::min(12)
            ->mixedCase()
            ->letters()
            ->numbers()
            ->symbols()
        );

        $expectedRules = 'minlength: 12; required: lower; required: upper; required: digit; required: special;';

        $this->get('/register')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/register')
                ->where('passwordRules', $expectedRules)
            );

        $this->get('/reset-password/sample-reset-token?email=pelapor@kampus.test')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/reset-password')
                ->where('passwordRules', $expectedRules)
            );

        $this->actingAs($user)->get('/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('profile/edit')
                ->where('passwordRules', $expectedRules)
            );
    } finally {
        Password::defaults(fn (): ?Password => null);
    }
});
