import { Form, Head, Link } from '@inertiajs/react';
import { CheckCircle2, Mail } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { AuthGlassLayout } from '@/layouts/auth-glass-layout';
import { login } from '@/routes';
import { email } from '@/routes/password';

type Props = {
    status?: string;
};

const INPUT_CLASS =
    'h-11 rounded-[12px] border-[#d6e1e4] bg-[#f8fbfc] px-3.5 text-[13.5px] text-[#17252c] placeholder:text-[#6e838b] focus-visible:border-[#17878f] focus-visible:bg-white focus-visible:ring-[#17878f]/20';
const ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';

export default function ForgotPassword({ status }: Props) {
    return (
        <AuthGlassLayout
            title="Lupa Kata Sandi"
            description="Masukkan email kampus Anda untuk menerima tautan pengaturan ulang kata sandi."
        >
            <Head title="Lupa Kata Sandi" />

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
                {...email.form()}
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
                                    autoFocus
                                    placeholder="nama@kampus.ac.id"
                                    aria-invalid={Boolean(errors.email)}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={errors.email}
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <Button
                                type="submit"
                                disabled={processing}
                                data-test="email-password-reset-link-button"
                                className="mt-1 h-11 w-full rounded-full bg-[#183842] px-5 text-[13.5px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.18)] transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:ring-offset-2"
                            >
                                {processing ? (
                                    <Spinner aria-hidden="true" />
                                ) : (
                                    <Mail
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                )}
                                <span>
                                    {processing
                                        ? 'Mengirim...'
                                        : 'Kirim Tautan Reset'}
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
