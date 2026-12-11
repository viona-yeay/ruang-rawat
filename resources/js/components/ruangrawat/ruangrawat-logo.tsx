import { cn } from '@/lib/utils';

type RuangRawatSymbolProps = {
    variant?: 'color' | 'on-dark' | 'mono-current';
    size?: 'default' | 'small';
    className?: string;
    title?: string;
};

/**
 * Official RuangRawat "Sudut Rawat" isometric room & 3D restoration checkmark mark.
 * Built on exact 30°/90° isometric coordinates (viewBox 0 0 256 256).
 */
export function RuangRawatSymbol({
    variant = 'color',
    size = 'default',
    className,
    title,
}: RuangRawatSymbolProps) {
    const wallPath =
        size === 'small'
            ? 'M 128 22 L 28 79.74 V 174 L 71.3 199 V 104.74 L 128 72 L 173 97.98 V 47.98 L 128 22 Z'
            : variant === 'on-dark'
              ? 'M 128 32 L 42 81.65 V 170.5 L 80.11 192.5 V 103.65 L 128 76 L 167.84 99 V 55 L 128 32 Z'
              : 'M 128 30 L 40 80.81 V 172 L 81.57 196 V 104.81 L 128 78 L 169.57 102 V 54 L 128 30 Z';

    const checkPath =
        size === 'small'
            ? 'M 100 135.83 L 128 152 L 228 94.26 V 176.26 L 128 234 L 100 217.83 V 135.83 Z'
            : variant === 'on-dark'
              ? 'M 103 135 L 128 149.43 L 214 99.78 V 174.03 L 128 223.68 L 103 209.25 V 135 Z'
              : 'M 102 134 L 128 149.01 L 216 98.2 V 175.19 L 128 226 L 102 210.99 V 134 Z';

    const wallFill =
        variant === 'on-dark'
            ? '#FFFFFF'
            : variant === 'mono-current'
              ? 'currentColor'
              : '#183842';

    const checkFill =
        variant === 'on-dark'
            ? '#5EEAD4'
            : variant === 'mono-current'
              ? 'currentColor'
              : '#177E86';

    return (
        <svg
            viewBox="0 0 256 256"
            fill="none"
            aria-hidden={title ? undefined : true}
            role={title ? 'img' : undefined}
            className={cn('shrink-0', className)}
        >
            {title ? <title>{title}</title> : null}
            <path fill={wallFill} d={wallPath} />
            <path fill={checkFill} d={checkPath} />
        </svg>
    );
}
