import { Form, Head, Link } from '@inertiajs/react';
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
    'h-12 rounded-[16px] border-[#63838b] bg-white px-4 text-[14px] text-[#17252c] shadow-none placeholder:text-[#597078] focus-visible:border-[#15757d] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#15757d]';
const ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';
const FOOTER_LINK_CLASS =
    'inline-flex min-h-11 items-center font-semibold text-[#115e65] underline decoration-[#115e65]/60 underline-offset-4 transition-colors hover:text-[#183842] hover:decoration-[#183842] active:opacity-80 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[#15757d] focus-visible:outline-none';

export default function Register({ passwordRules }: Props) {
    const passwordGuide = describePasswordRules(passwordRules);

    return (
        <AuthGlassLayout
            title="Daftar Akun Pelapor"
            description="Buat akun untuk mengirim laporan kerusakan dan memantau perbaikan fasilitas kampus."
            maxWidthClass="max-w-[480px]"
            footer={
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <span>
                        Sudah memiliki akun?{' '}
                        <Link href={login()} className={FOOTER_LINK_CLASS}>
                            Masuk
                        </Link>
                    </span>
                    <span className="text-[12.5px] text-[#364d54]">
                        Khusus mahasiswa, dosen, dan staf
                    </span>
                </div>
            }
        >
            <Head title="Daftar Akun Pelapor" />

            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <div className="grid gap-4">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="name"
                                className="pl-1 text-[13px] font-medium text-[#364d54]"
                            >
                                Nama Lengkap
                            </Label>
                            <Input
                                id="name"
                                type="text"
                                required
                                autoFocus
                                autoComplete="name"
                                name="name"
                                placeholder="Nama lengkap sesuai identitas kampus"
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
                                className="pl-1 text-[13px] font-medium text-[#364d54]"
                            >
                                Email Kampus
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                required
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
                                    className="pl-1 text-[13px] font-medium text-[#364d54]"
                                >
                                    NIM / NIP (Opsional)
                                </Label>
                                <Input
                                    id="identity_number"
                                    type="text"
                                    name="identity_number"
                                    maxLength={64}
                                    placeholder="Nomor induk kampus"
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
                                    className="pl-1 text-[13px] font-medium text-[#364d54]"
                                >
                                    No. HP / WhatsApp (Opsional)
                                </Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    autoComplete="tel"
                                    name="phone"
                                    maxLength={32}
                                    placeholder="Nomor telepon aktif"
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
                                    className="pl-1 text-[13px] font-medium text-[#364d54]"
                                >
                                    Kata Sandi
                                </Label>
                                <PasswordInput
                                    id="password"
                                    required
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
                                    className="pl-1 text-[13px] font-medium text-[#364d54]"
                                >
                                    Konfirmasi Kata Sandi
                                </Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    required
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

                        <p className="pl-1 text-[12px] leading-relaxed text-[#364d54]">
                            {passwordGuide.hint}
                        </p>

                        <Button
                            type="submit"
                            disabled={processing}
                            data-test="register-user-button"
                            className="mt-1 h-12 w-full rounded-full bg-[#15757d] px-6 text-[14.5px] font-semibold text-white transition-[background-color,transform] hover:bg-[#115e65] focus-visible:ring-2 focus-visible:ring-[#183842] focus-visible:ring-offset-2 active:scale-[0.99] disabled:opacity-65 motion-reduce:active:scale-100"
                        >
                            {processing ? <Spinner aria-hidden="true" /> : null}
                            <span>
                                {processing
                                    ? 'Mendaftarkan...'
                                    : 'Daftar Akun Pelapor'}
                            </span>
                        </Button>
                    </div>
                )}
            </Form>
        </AuthGlassLayout>
    );
}
