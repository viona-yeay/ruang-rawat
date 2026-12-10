export type ParsedPasswordRules = {
    minLength: number;
    requiresMixedCase: boolean;
    requiresLetters: boolean;
    requiresNumbers: boolean;
    requiresSymbols: boolean;
    placeholder: string;
    hint: string;
};

function formatIndonesianList(items: string[]): string {
    if (items.length === 0) {
        return '';
    }

    if (items.length === 1) {
        return items[0];
    }

    if (items.length === 2) {
        return `${items[0]} dan ${items[1]}`;
    }

    return `${items.slice(0, -1).join(', ')}, dan ${items[items.length - 1]}`;
}

export function describePasswordRules(
    passwordRules?: string,
): ParsedPasswordRules {
    const rules = passwordRules ?? '';
    const minMatch = rules.match(/minlength:\s*(\d+)/i);
    const minLength = minMatch ? Number.parseInt(minMatch[1], 10) : 8;

    const hasLower = /required:\s*lower/i.test(rules);
    const hasUpper = /required:\s*upper/i.test(rules);
    const requiresMixedCase = hasLower && hasUpper;
    const requiresLetters = hasLower || hasUpper;
    const requiresNumbers = /required:\s*digit/i.test(rules);
    const requiresSymbols = /required:\s*special/i.test(rules);

    const requirements: string[] = [];

    if (requiresMixedCase) {
        requirements.push('huruf besar dan kecil');
    } else if (requiresLetters) {
        requirements.push('huruf');
    }

    if (requiresNumbers) {
        requirements.push('angka');
    }

    if (requiresSymbols) {
        requirements.push('simbol');
    }

    const placeholder = `Minimal ${minLength} karakter`;
    const hint =
        requirements.length > 0
            ? `Gunakan kata sandi minimal ${minLength} karakter dengan kombinasi ${formatIndonesianList(requirements)}.`
            : `Gunakan kata sandi minimal ${minLength} karakter yang sulit ditebak.`;

    return {
        minLength,
        requiresMixedCase,
        requiresLetters,
        requiresNumbers,
        requiresSymbols,
        placeholder,
        hint,
    };
}
