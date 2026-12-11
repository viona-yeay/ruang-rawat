import { Form, Head, Link } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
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
    'h-12 rounded-[16px] border-[#63838b] bg-white px-4 text-[14px] text-[#17252c] shadow-none placeholder:text-[#597078] focus-visible:border-[#15757d] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#15757d]';
const ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';
const FOOTER_LINK_CLASS =
    'inline-flex min-h-11 items-center font-semibold text-[#115e65] underline decoration-[#115e65]/60 underline-offset-4 transition-colors hover:text-[#183842] hover:decoration-[#183842] active:opacity-80 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[#15757d] focus-visible:outline-none';

export default function Login({ status, canResetPassword }: Props) {
    return (
        <AuthGlassLayout
            title="Masuk ke Akun Anda"
            description="Gunakan email kampus dan kata sandi untuk melapor atau memantau pemeliharaan fasilitas."
            footer={
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <span>
                        Belum punya akun pelapor?{' '}
                        <Link href={register()} className={FOOTER_LINK_CLASS}>
                            Daftar Akun Pelapor
                        </Link>
                    </span>

                    {canResetPassword ? (
                        <Link href={request()} className={FOOTER_LINK_CLASS}>
                            Lupa kata sandi?
                        </Link>
                    ) : null}
                </div>
            }
        >
            <Head title="Masuk" />

            {status ? (
                <div
                    role="status"
                    aria-live="polite"
                    className="mb-5 flex items-center gap-2.5 rounded-[16px] border border-[#166534]/30 bg-[#f0fdf4] px-4 py-3 text-[13px] font-medium text-[#166534]"
                >
                    <CheckCircle2
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#15803d]"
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
                                autoFocus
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
                            <Label
                                htmlFor="password"
                                className="pl-1 text-[13px] font-medium text-[#364d54]"
                            >
                                Kata Sandi
                            </Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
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

                        <div className="flex min-h-11 items-center gap-2.5 pl-1">
                            <Checkbox
                                id="remember"
                                name="remember"
                                className="size-4.5 border-[#63838b] bg-white focus-visible:border-[#15757d] focus-visible:ring-2 focus-visible:ring-[#15757d] data-[state=checked]:border-[#15757d] data-[state=checked]:bg-[#15757d]"
                            />
                            <Label
                                htmlFor="remember"
                                className="py-2 text-[13.5px] font-normal text-[#364d54]"
                            >
                                Ingat saya di perangkat ini
                            </Label>
                        </div>

                        <Button
                            type="submit"
                            disabled={processing}
                            data-test="login-button"
                            className="mt-1 h-12 w-full rounded-full bg-[#15757d] px-6 text-[14.5px] font-semibold text-white transition-[background-color,transform] hover:bg-[#115e65] focus-visible:ring-2 focus-visible:ring-[#183842] focus-visible:ring-offset-2 active:scale-[0.99] disabled:opacity-65 motion-reduce:active:scale-100"
                        >
                            {processing ? <Spinner aria-hidden="true" /> : null}
                            <span>{processing ? 'Memproses...' : 'Masuk'}</span>
                        </Button>
                    </div>
                )}
            </Form>
        </AuthGlassLayout>
    );
}
