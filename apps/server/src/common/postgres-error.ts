export interface PostgresErrorLike {
    code?: string;
    constraint?: string;
    detail?: string;
}

export function isPostgresErrorLike(error: unknown): error is PostgresErrorLike {
    return typeof error === 'object' && error !== null;
}

export function isUniqueViolation(error: unknown, constraint?: string): boolean {
    if (!isPostgresErrorLike(error)) return false;
    return (
        error.code === '23505' &&
        (!constraint || error.constraint === constraint)
    );
}
