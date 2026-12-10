import { Form, Head, Link } from '@inertiajs/react';
import { CheckCircle2, LogIn } from 'lucide-react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { AuthGlassLayout } from '@/layouts/auth-glass-layout';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

const INPUT_CLASS =
    'h-11 rounded-[12px] border-[#d6e1e4] bg-[#f8fbfc] px-3.5 text-[13.5px] text-[#17252c] placeholder:text-[#6e838b] focus-visible:border-[#17878f] focus-visible:bg-white focus-visible:ring-[#17878f]/20';
const ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';

export default function Login({ status, canResetPassword }: Props) {
    return (
        <AuthGlassLayout
            title="Masuk ke Akun Anda"
            description="Gunakan email kampus dan kata sandi untuk melapor atau memantau perbaikan fasilitas."
        >
            <Head title="Masuk" />

            {status ? (
                <div
                    role="status"
                    aria-live="polite"
                    className="mb-4 flex items-center gap-2.5 rounded-[14px] border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-[13px] font-medium text-[#166534]"
                >
                    <CheckCircle2
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#16a34a]"
                    />
                    <span>{status}</span>
                </div>
            ) : null}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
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
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder="nama@kampus.ac.id"
                                    aria-invalid={Boolean(errors.email)}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={errors.email}
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <Label
                                        htmlFor="password"
                                        className="text-[13px] font-medium text-[#1a2c33]"
                                    >
                                        Kata Sandi
                                    </Label>
                                    {canResetPassword ? (
                                        <Link
                                            href={request()}
                                            tabIndex={5}
                                            className="text-[12.5px] font-medium text-[#176c74] underline-offset-4 transition-colors hover:text-[#12555c] hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                        >
                                            Lupa kata sandi?
                                        </Link>
                                    ) : null}
                                </div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder="Masukkan kata sandi"
                                    aria-invalid={Boolean(errors.password)}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={errors.password}
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="flex items-center gap-2.5 pt-0.5">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                    className="border-[#b7c8cd] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                                />
                                <Label
                                    htmlFor="remember"
                                    className="text-[13px] font-normal text-[#475d64]"
                                >
                                    Ingat saya di perangkat ini
                                </Label>
                            </div>

                            <Button
                                type="submit"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                                className="mt-1 h-11 w-full rounded-full bg-[#183842] px-5 text-[13.5px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.18)] transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:ring-offset-2"
                            >
                                {processing ? (
                                    <Spinner aria-hidden="true" />
                                ) : (
                                    <LogIn
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                )}
                                <span>
                                    {processing ? 'Memproses...' : 'Masuk'}
                                </span>
                            </Button>
                        </div>

                        <div className="border-t border-[#edf2f4] pt-4 text-center text-[13px] text-[#566b72]">
                            Belum punya akun pelapor?{' '}
                            <Link
                                href={register()}
                                tabIndex={6}
                                className="font-medium text-[#176c74] underline-offset-4 transition-colors hover:text-[#12555c] hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                            >
                                Daftar Akun Pelapor
                            </Link>
                        </div>
                    </>
                )}
            </Form>
        </AuthGlassLayout>
    );
}
