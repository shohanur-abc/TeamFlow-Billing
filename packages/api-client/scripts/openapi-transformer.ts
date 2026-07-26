import { defineTransformer } from 'orval'
import type { OpenApiDocument } from 'orval'

type JsonObject = Record<string, unknown>

const ENVELOPE_FIELDS = [
    'success',
    'data',
    'message',
    'errors',
] as const

const STRING_FORMATS = new Set([
    'date',
    'date-time',
    'uuid',
    'email',
    'uri',
    'url',
    'hostname',
    'ipv4',
    'ipv6',
    'byte',
    'binary',
    'password',
])

const COMPOSITION_KEYS = [
    'allOf',
    'oneOf',
    'anyOf',
] as const

const isObject = (value: unknown): value is JsonObject =>
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)

const hasOwn = <
    T extends object,
    K extends PropertyKey,
>(
    value: T,
    key: K,
): value is T & Record<K, unknown> =>
    Object.prototype.hasOwnProperty.call(value, key)

const isReference = (
    value: unknown,
): value is JsonObject & { $ref: string } =>
    isObject(value) &&
    typeof value.$ref === 'string'

const decodeReferencePart = (value: string): string =>
    value
        .replaceAll('~1', '/')
        .replaceAll('~0', '~')

const resolveLocalReference = (
    document: OpenApiDocument,
    reference: string,
): JsonObject | undefined => {
    if (!reference.startsWith('#/')) {
        return undefined
    }

    const resolved = reference
        .slice(2)
        .split('/')
        .map(decodeReferencePart)
        .reduce<unknown>(
            (current, key) =>
                isObject(current)
                    ? current[key]
                    : undefined,
            document,
        )

    return isObject(resolved)
        ? resolved
        : undefined
}

const inferJsonType = (
    value: unknown,
):
    | 'string'
    | 'number'
    | 'boolean'
    | 'array'
    | 'object'
    | undefined => {
    if (typeof value === 'string') return 'string'
    if (typeof value === 'number') return 'number'
    if (typeof value === 'boolean') return 'boolean'
    if (Array.isArray(value)) return 'array'
    if (isObject(value)) return 'object'

    return undefined
}

const normalizeSchema = (
    input: unknown,
    visited = new WeakSet<object>(),
): void => {
    if (
        !isObject(input) ||
        isReference(input) ||
        visited.has(input)
    ) {
        return
    }

    visited.add(input)

    const properties = isObject(input.properties)
        ? input.properties
        : undefined

    const hasDeclaredProperties =
        properties !== undefined &&
        Object.keys(properties).length > 0

    const hasAdditionalProperties =
        hasOwn(input, 'additionalProperties') &&
        input.additionalProperties !== false &&
        input.additionalProperties !== undefined

    const hasObjectShape =
        hasDeclaredProperties ||
        hasAdditionalProperties

    const format =
        typeof input.format === 'string'
            ? input.format.toLowerCase()
            : undefined

    /*
     * NestJS may expose Date, UUID and similar primitive fields
     * as empty object schemas.
     */
    if (
        format &&
        STRING_FORMATS.has(format) &&
        !hasDeclaredProperties
    ) {
        input.type = 'string'

        delete input.properties
        delete input.additionalProperties
        delete input.items
    } else if (hasOwn(input, 'example')) {
        const inferredType = inferJsonType(
            input.example,
        )

        const currentType =
            typeof input.type === 'string'
                ? input.type
                : undefined

        const isEmptyObjectDeclaration =
            currentType === 'object' &&
            !hasObjectShape

        if (
            inferredType &&
            (!currentType ||
                isEmptyObjectDeclaration)
        ) {
            input.type = inferredType

            if (inferredType !== 'object') {
                delete input.properties
                delete input.additionalProperties
            }

            if (inferredType !== 'array') {
                delete input.items
            }
        }
    }

    if (properties) {
        for (const propertySchema of Object.values(
            properties,
        )) {
            normalizeSchema(
                propertySchema,
                visited,
            )
        }
    }

    normalizeSchema(input.items, visited)

    for (const key of COMPOSITION_KEYS) {
        const schemas = input[key]

        if (!Array.isArray(schemas)) {
            continue
        }

        for (const schema of schemas) {
            normalizeSchema(schema, visited)
        }
    }

    if (isObject(input.additionalProperties)) {
        normalizeSchema(
            input.additionalProperties,
            visited,
        )
    }
}

const normalizeDocumentSchemas = (
    document: OpenApiDocument,
): void => {
    const visited = new WeakSet<object>()

    const walk = (value: unknown): void => {
        if (Array.isArray(value)) {
            for (const item of value) {
                walk(item)
            }

            return
        }

        if (
            !isObject(value) ||
            visited.has(value)
        ) {
            return
        }

        visited.add(value)

        for (const [key, child] of Object.entries(
            value,
        )) {
            if (key === 'schema') {
                normalizeSchema(child)
                continue
            }

            if (
                key === 'schemas' &&
                isObject(child)
            ) {
                for (const schema of Object.values(
                    child,
                )) {
                    normalizeSchema(schema)
                }

                continue
            }

            walk(child)
        }
    }

    walk(document)
}

const isEnvelopeSchema = (
    schema: JsonObject,
): boolean => {
    const properties = isObject(schema.properties)
        ? schema.properties
        : undefined

    if (
        !properties ||
        !hasOwn(properties, 'data')
    ) {
        return false
    }

    const required = new Set(
        Array.isArray(schema.required)
            ? schema.required.filter(
                (field): field is string =>
                    typeof field === 'string',
            )
            : [],
    )

    return ENVELOPE_FIELDS.every((field) =>
        required.has(field),
    )
}

const unwrapEnvelopeResponses = (
    document: OpenApiDocument,
): void => {
    const paths = isObject(document.paths)
        ? document.paths
        : {}

    for (const pathItem of Object.values(paths)) {
        if (!isObject(pathItem)) continue

        for (const operation of Object.values(
            pathItem,
        )) {
            if (!isObject(operation)) continue

            const responses = isObject(
                operation.responses,
            )
                ? operation.responses
                : undefined

            if (!responses) continue

            for (const [status, response] of Object.entries(
                responses,
            )) {
                if (
                    !status.startsWith('2') ||
                    !isObject(response)
                ) {
                    continue
                }

                const resolvedResponse =
                    isReference(response)
                        ? resolveLocalReference(
                            document,
                            response.$ref,
                        )
                        : response

                if (!resolvedResponse) continue

                const content = isObject(
                    resolvedResponse.content,
                )
                    ? resolvedResponse.content
                    : undefined

                if (!content) continue

                for (const [mediaType, media] of Object.entries(
                    content,
                )) {
                    const isJsonContent =
                        mediaType ===
                        'application/json' ||
                        mediaType.endsWith('+json')

                    if (
                        !isJsonContent ||
                        !isObject(media)
                    ) {
                        continue
                    }

                    const originalSchema =
                        media.schema

                    if (!isObject(originalSchema)) {
                        continue
                    }

                    const resolvedSchema =
                        isReference(originalSchema)
                            ? resolveLocalReference(
                                document,
                                originalSchema.$ref,
                            )
                            : originalSchema

                    if (
                        !resolvedSchema ||
                        !isEnvelopeSchema(
                            resolvedSchema,
                        )
                    ) {
                        continue
                    }

                    const properties = isObject(
                        resolvedSchema.properties,
                    )
                        ? resolvedSchema.properties
                        : undefined

                    const dataSchema =
                        properties?.data

                    if (dataSchema !== undefined) {
                        media.schema = dataSchema
                    }
                }
            }
        }
    }
}

export const transformOpenApiDocument = (
    input: OpenApiDocument,
): OpenApiDocument => {
    const document = structuredClone(input)

    unwrapEnvelopeResponses(document)
    normalizeDocumentSchemas(document)

    return document
}

export default defineTransformer(
    transformOpenApiDocument,
)