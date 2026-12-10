import { Form, Head, Link } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { AuthGlassLayout } from '@/layouts/auth-glass-layout';
import { describePasswordRules } from '@/lib/password-rules';
import { login } from '@/routes';
import { update } from '@/routes/password';

type Props = {
    token: string;
    email?: string | null;
    passwordRules: string;
};

const INPUT_CLASS =
    'h-11 rounded-[12px] border-[#d6e1e4] bg-[#f8fbfc] px-3.5 text-[13.5px] text-[#17252c] placeholder:text-[#6e838b] focus-visible:border-[#17878f] focus-visible:bg-white focus-visible:ring-[#17878f]/20';
const READONLY_INPUT_CLASS =
    'h-11 rounded-[12px] border-[#e2eaec] bg-[#eef3f5] px-3.5 text-[13.5px] text-[#475d64]';
const ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';

export default function ResetPassword({ token, email, passwordRules }: Props) {
    const hasPresetEmail = Boolean(email);
    const passwordGuide = describePasswordRules(passwordRules);

    return (
        <AuthGlassLayout
            title="Atur Ulang Kata Sandi"
            description="Buat kata sandi baru yang kuat untuk mengamankan kembali akun RuangRawat Anda."
        >
            <Head title="Atur Ulang Kata Sandi" />

            <Form
                {...update.form()}
                transform={(data) => ({
                    ...data,
                    token,
                    email: email || data.email,
                })}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-4">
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
                                    name="email"
                                    required
                                    autoComplete="email"
                                    autoFocus={!hasPresetEmail}
                                    defaultValue={email ?? ''}
                                    readOnly={hasPresetEmail}
                                    placeholder="nama@kampus.ac.id"
                                    aria-invalid={Boolean(
                                        errors.email || errors.token,
                                    )}
                                    className={
                                        hasPresetEmail
                                            ? READONLY_INPUT_CLASS
                                            : INPUT_CLASS
                                    }
                                />
                                <InputError
                                    message={errors.email}
                                    className={ERROR_CLASS}
                                />
                                <InputError
                                    message={errors.token}
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="password"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    Kata Sandi Baru
                                </Label>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    autoComplete="new-password"
                                    autoFocus={hasPresetEmail}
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
                                    name="password_confirmation"
                                    required
                                    autoComplete="new-password"
                                    placeholder="Ulangi kata sandi baru"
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

                            <p className="text-[11.5px] leading-relaxed text-[#566b72]">
                                {passwordGuide.hint}
                            </p>

                            <Button
                                type="submit"
                                disabled={processing}
                                data-test="reset-password-button"
                                className="mt-1 h-11 w-full rounded-full bg-[#183842] px-5 text-[13.5px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.18)] transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:ring-offset-2"
                            >
                                {processing ? (
                                    <Spinner aria-hidden="true" />
                                ) : (
                                    <KeyRound
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                )}
                                <span>
                                    {processing
                                        ? 'Menyimpan...'
                                        : 'Atur Ulang Kata Sandi'}
                                </span>
                            </Button>
                        </div>

                        <div className="border-t border-[#edf2f4] pt-4 text-center text-[13px] text-[#566b72]">
                            Ingat kata sandi Anda?{' '}
                            <Link
                                href={login()}
                                className="font-medium text-[#176c74] underline-offset-4 transition-colors hover:text-[#12555c] hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                            >
                                Kembali ke halaman masuk
                            </Link>
                        </div>
                    </>
                )}
            </Form>
        </AuthGlassLayout>
    );
}
