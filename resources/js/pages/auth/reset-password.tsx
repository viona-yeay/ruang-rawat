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
import { update } from '@/routes/password';

type Props = {
    token: string;
    email?: string | null;
    passwordRules: string;
};

const INPUT_CLASS =
    'h-12 rounded-[16px] border-[#63838b] bg-white px-4 text-[14px] text-[#17252c] shadow-none placeholder:text-[#597078] focus-visible:border-[#15757d] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#15757d]';
const READONLY_INPUT_CLASS =
    'h-12 rounded-[16px] border-[#63838b] bg-[#edf4f5] px-4 text-[14px] text-[#364d54] shadow-none';
const ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';
const FOOTER_LINK_CLASS =
    'inline-flex min-h-11 items-center font-semibold text-[#115e65] underline decoration-[#115e65]/60 underline-offset-4 transition-colors hover:text-[#183842] hover:decoration-[#183842] active:opacity-80 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[#15757d] focus-visible:outline-none';

export default function ResetPassword({ token, email, passwordRules }: Props) {
    const hasPresetEmail = Boolean(email);
    const passwordGuide = describePasswordRules(passwordRules);

    return (
        <AuthGlassLayout
            title="Atur Ulang Kata Sandi"
            description="Buat kata sandi baru yang kuat untuk mengamankan kembali akun RuangRawat Anda."
            footer={
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <span>
                        Ingat kata sandi Anda?{' '}
                        <Link href={login()} className={FOOTER_LINK_CLASS}>
                            Kembali ke halaman masuk
                        </Link>
                    </span>
                </div>
            }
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
                    <div className="grid gap-4">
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
                                className="pl-1 text-[13px] font-medium text-[#364d54]"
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
                                className="pl-1 text-[13px] font-medium text-[#364d54]"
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

                        <p className="pl-1 text-[12px] leading-relaxed text-[#364d54]">
                            {passwordGuide.hint}
                        </p>

                        <Button
                            type="submit"
                            disabled={processing}
                            data-test="reset-password-button"
                            className="mt-1 h-12 w-full rounded-full bg-[#15757d] px-6 text-[14.5px] font-semibold text-white transition-[background-color,transform] hover:bg-[#115e65] focus-visible:ring-2 focus-visible:ring-[#183842] focus-visible:ring-offset-2 active:scale-[0.99] disabled:opacity-65 motion-reduce:active:scale-100"
                        >
                            {processing ? <Spinner aria-hidden="true" /> : null}
                            <span>
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Atur Ulang Kata Sandi'}
                            </span>
                        </Button>
                    </div>
                )}
            </Form>
        </AuthGlassLayout>
    );
}
