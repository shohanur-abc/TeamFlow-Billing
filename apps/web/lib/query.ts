import type { UseQueryResult } from "@tanstack/react-query"

export function getDefinedQueryData<TData, TError>(query: UseQueryResult<TData, TError>): TData {
    if (query.data === undefined) {
        throw new Error("Query requires placeholderData or initialData")
    }

    return query.data
}
