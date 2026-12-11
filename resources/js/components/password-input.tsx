import { Eye, EyeOff } from 'lucide-react';
import type { ComponentProps, Ref } from 'react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function PasswordInput({
    className,
    ref,
    showPasswordLabel = 'Tampilkan kata sandi',
    hidePasswordLabel = 'Sembunyikan kata sandi',
    ...props
}: Omit<ComponentProps<'input'>, 'type'> & {
    ref?: Ref<HTMLInputElement>;
    showPasswordLabel?: string;
    hidePasswordLabel?: string;
}) {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="relative">
            <Input
                type={showPassword ? 'text' : 'password'}
                className={cn(className, 'pr-12')}
                ref={ref}
                {...props}
            />
            <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-[16px] text-[#364d54] transition-colors hover:text-[#17252c] focus-visible:ring-2 focus-visible:ring-[#15757d] focus-visible:outline-none focus-visible:ring-inset active:scale-95"
                aria-label={
                    showPassword ? hidePasswordLabel : showPasswordLabel
                }
                aria-pressed={showPassword}
            >
                {showPassword ? (
                    <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                    <Eye aria-hidden="true" className="size-4" />
                )}
            </button>
        </div>
    );
}
