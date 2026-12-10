import { Form, Head, Link } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { AuthGlassLayout } from '@/layouts/auth-glass-layout';
import { describePasswordRules } from '@/lib/password-rules';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

const INPUT_CLASS =
    'h-11 rounded-[12px] border-[#d6e1e4] bg-[#f8fbfc] px-3.5 text-[13.5px] text-[#17252c] placeholder:text-[#6e838b] focus-visible:border-[#17878f] focus-visible:bg-white focus-visible:ring-[#17878f]/20';
const ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';

export default function Register({ passwordRules }: Props) {
    const passwordGuide = describePasswordRules(passwordRules);

    return (
        <AuthGlassLayout
            title="Daftar Akun Pelapor"
            description="Buat akun untuk mengirim laporan kerusakan dan mengikuti progres perbaikan fasilitas kampus."
            maxWidthClass="max-w-[520px]"
        >
            <Head title="Daftar Akun Pelapor" />

            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-4">
                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="name"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    Nama Lengkap
                                </Label>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="name"
                                    name="name"
                                    placeholder="Contoh: Andi Pratama"
                                    aria-invalid={Boolean(errors.name)}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={errors.name}
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="email"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    Email Kampus
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    tabIndex={2}
                                    autoComplete="email"
                                    name="email"
                                    placeholder="nama@kampus.ac.id"
                                    aria-invalid={Boolean(errors.email)}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={errors.email}
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="identity_number"
                                        className="text-[13px] font-medium text-[#1a2c33]"
                                    >
                                        NIM / NIP (Opsional)
                                    </Label>
                                    <Input
                                        id="identity_number"
                                        type="text"
                                        tabIndex={3}
                                        name="identity_number"
                                        maxLength={64}
                                        placeholder="Contoh: 2401001"
                                        aria-invalid={Boolean(
                                            errors.identity_number,
                                        )}
                                        className={INPUT_CLASS}
                                    />
                                    <InputError
                                        message={errors.identity_number}
                                        className={ERROR_CLASS}
                                    />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="phone"
                                        className="text-[13px] font-medium text-[#1a2c33]"
                                    >
                                        No. HP / WhatsApp (Opsional)
                                    </Label>
                                    <Input
                                        id="phone"
                                        type="tel"
                                        tabIndex={4}
                                        autoComplete="tel"
                                        name="phone"
                                        maxLength={32}
                                        placeholder="081234567890"
                                        aria-invalid={Boolean(errors.phone)}
                                        className={INPUT_CLASS}
                                    />
                                    <InputError
                                        message={errors.phone}
                                        className={ERROR_CLASS}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="password"
                                        className="text-[13px] font-medium text-[#1a2c33]"
                                    >
                                        Kata Sandi
                                    </Label>
                                    <PasswordInput
                                        id="password"
                                        required
                                        tabIndex={5}
                                        autoComplete="new-password"
                                        name="password"
                                        placeholder={passwordGuide.placeholder}
                                        passwordrules={passwordRules}
                                        aria-invalid={Boolean(errors.password)}
                                        className={INPUT_CLASS}
                                    />
                                    <InputError
                                        message={errors.password}
                                        className={ERROR_CLASS}
                                    />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="password_confirmation"
                                        className="text-[13px] font-medium text-[#1a2c33]"
                                    >
                                        Konfirmasi Kata Sandi
                                    </Label>
                                    <PasswordInput
                                        id="password_confirmation"
                                        required
                                        tabIndex={6}
                                        autoComplete="new-password"
                                        name="password_confirmation"
                                        placeholder="Ulangi kata sandi"
                                        passwordrules={passwordRules}
                                        aria-invalid={Boolean(
                                            errors.password_confirmation,
                                        )}
                                        className={INPUT_CLASS}
                                    />
                                    <InputError
                                        message={errors.password_confirmation}
                                        className={ERROR_CLASS}
                                    />
                                </div>
                            </div>

                            <p className="text-[11.5px] leading-relaxed text-[#566b72]">
                                {passwordGuide.hint}
                            </p>

                            <p className="rounded-[12px] bg-[#f3f8f9] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#475d64]">
                                Pendaftaran mandiri otomatis membuat akun{' '}
                                <strong className="font-medium text-[#17252c]">
                                    Pelapor
                                </strong>{' '}
                                aktif untuk mahasiswa, dosen, dan staf kampus.
                            </p>

                            <Button
                                type="submit"
                                tabIndex={7}
                                disabled={processing}
                                data-test="register-user-button"
                                className="mt-1 h-11 w-full rounded-full bg-[#183842] px-5 text-[13.5px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.18)] transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:ring-offset-2"
                            >
                                {processing ? (
                                    <Spinner aria-hidden="true" />
                                ) : (
                                    <UserPlus
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                )}
                                <span>
                                    {processing
                                        ? 'Mendaftarkan...'
                                        : 'Daftar Akun Pelapor'}
                                </span>
                            </Button>
                        </div>

                        <div className="border-t border-[#edf2f4] pt-4 text-center text-[13px] text-[#566b72]">
                            Sudah memiliki akun?{' '}
                            <Link
                                href={login()}
                                tabIndex={8}
                                className="font-medium text-[#176c74] underline-offset-4 transition-colors hover:text-[#12555c] hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                            >
                                Masuk
                            </Link>
                        </div>
                    </>
                )}
            </Form>
        </AuthGlassLayout>
    );
}
