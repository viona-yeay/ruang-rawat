import { Form, Head, Link } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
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
    'h-12 rounded-[16px] border-[#63838b] bg-white px-4 text-[14px] text-[#17252c] shadow-none placeholder:text-[#597078] focus-visible:border-[#15757d] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#15757d]';
const ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';
const FOOTER_LINK_CLASS =
    'inline-flex min-h-11 items-center font-semibold text-[#115e65] underline decoration-[#115e65]/60 underline-offset-4 transition-colors hover:text-[#183842] hover:decoration-[#183842] active:opacity-80 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[#15757d] focus-visible:outline-none';

export default function ForgotPassword({ status }: Props) {
    return (
        <AuthGlassLayout
            title="Lupa Kata Sandi"
            description="Masukkan email kampus Anda untuk menerima tautan pengaturan ulang kata sandi."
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
            <Head title="Lupa Kata Sandi" />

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
                {...email.form()}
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
                            className="mt-1 h-12 w-full rounded-full bg-[#15757d] px-6 text-[14.5px] font-semibold text-white transition-[background-color,transform] hover:bg-[#115e65] focus-visible:ring-2 focus-visible:ring-[#183842] focus-visible:ring-offset-2 active:scale-[0.99] disabled:opacity-65 motion-reduce:active:scale-100"
                        >
                            {processing ? <Spinner aria-hidden="true" /> : null}
                            <span>
                                {processing
                                    ? 'Mengirim...'
                                    : 'Kirim Tautan Reset'}
                            </span>
                        </Button>
                    </div>
                )}
            </Form>
        </AuthGlassLayout>
    );
}
