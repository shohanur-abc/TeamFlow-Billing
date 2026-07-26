import { mkdir, readFile, writeFile, } from 'node:fs/promises'
import { dirname } from 'node:path'

import type { OpenApiDocument } from 'orval'


type JsonObject = Record<string, unknown>

type GeneratedExample = {
    schemaName: string
    exportName: string
    value: unknown
}

type GeneratorOptions = {
    source: string
    outputPath: string
    modelsImportPath: string
}

const IDENTIFIER_PATTERN =
    /^[A-Za-z_$][A-Za-z0-9_$]*$/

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

const deepEqual = (
    left: unknown,
    right: unknown,
): boolean =>
    JSON.stringify(left) === JSON.stringify(right)

class OpenApiExampleGenerator {
    private document!: OpenApiDocument

    constructor(
        private readonly options: GeneratorOptions,
    ) { }

    async generate(): Promise<void> {
        const rawDocument =
            await this.loadDocument()

        this.document = rawDocument

        const examples =
            this.collectExamples()

        if (examples.length === 0) {
            throw new Error(
                'No OpenAPI schema examples were found.',
            )
        }

        const output = this.render(examples)

        await mkdir(
            dirname(this.options.outputPath),
            {
                recursive: true,
            },
        )

        console.log(
            `Generating ${examples.length} static examples → ${this.options.outputPath}...`,
        )
        await writeFile(
            this.options.outputPath,
            output,
            'utf8',
        )

        console.log(
            `Generated ${examples.length} static examples → ${this.options.outputPath}`,
        )
    }

    private async loadDocument(): Promise<OpenApiDocument> {
        const content = this.isRemoteSource(
            this.options.source,
        )
            ? await this.fetchDocument(
                this.options.source,
            )
            : await readFile(
                this.options.source,
                'utf8',
            )

        let parsed: unknown

        try {
            parsed = JSON.parse(content)
        } catch {
            throw new Error(
                `Invalid OpenAPI JSON: ${this.options.source}`,
            )
        }

        if (!isObject(parsed)) {
            throw new Error(
                'OpenAPI document must be an object.',
            )
        }

        return parsed as OpenApiDocument
    }

    private isRemoteSource(
        source: string,
    ): boolean {
        return /^https?:\/\//i.test(source)
    }

    private async fetchDocument(
        url: string,
    ): Promise<string> {
        const response = await fetch(url)

        if (!response.ok) {
            throw new Error(
                `Could not fetch OpenAPI document: ${response.status} ${response.statusText}`,
            )
        }

        return response.text()
    }

    private collectExamples(): GeneratedExample[] {
        const components = isObject(
            this.document.components,
        )
            ? this.document.components
            : undefined

        const schemas =
            components &&
                isObject(components.schemas)
                ? components.schemas
                : {}

        const examples: GeneratedExample[] = []

        for (const [schemaName, schema] of Object.entries(
            schemas,
        )) {
            this.assertValidIdentifier(schemaName)

            const value = this.createExample(
                schema,
                schemaName,
            )

            if (value === undefined) {
                continue
            }

            examples.push({
                schemaName,
                exportName: `${schemaName}Example`,
                value,
            })
        }

        return examples
    }

    private createExample(
        schemaValue: unknown,
        path: string,
        visitedReferences = new Set<string>(),
    ): unknown {
        if (!isObject(schemaValue)) {
            return undefined
        }

        if (hasOwn(schemaValue, 'example')) {
            this.validateExample(
                schemaValue.example,
                schemaValue,
                path,
            )

            return schemaValue.example
        }

        if (
            Array.isArray(schemaValue.examples) &&
            schemaValue.examples.length > 0
        ) {
            const example =
                schemaValue.examples[0]

            this.validateExample(
                example,
                schemaValue,
                path,
            )

            return example
        }

        if (isReference(schemaValue)) {
            if (
                visitedReferences.has(
                    schemaValue.$ref,
                )
            ) {
                return undefined
            }

            const resolved =
                this.resolveReference(
                    schemaValue.$ref,
                )

            if (!resolved) {
                return undefined
            }

            const nextVisited = new Set(
                visitedReferences,
            )

            nextVisited.add(schemaValue.$ref)

            return this.createExample(
                resolved,
                path,
                nextVisited,
            )
        }

        if (Array.isArray(schemaValue.allOf)) {
            const parts = schemaValue.allOf
                .map((schema, index) =>
                    this.createExample(
                        schema,
                        `${path}.allOf[${index}]`,
                        visitedReferences,
                    ),
                )
                .filter(
                    (value): value is JsonObject =>
                        isObject(value),
                )

            if (parts.length > 0) {
                return Object.assign({}, ...parts)
            }
        }

        const alternatives = [
            ...(Array.isArray(schemaValue.oneOf)
                ? schemaValue.oneOf
                : []),
            ...(Array.isArray(schemaValue.anyOf)
                ? schemaValue.anyOf
                : []),
        ]

        for (
            let index = 0;
            index < alternatives.length;
            index += 1
        ) {
            const value = this.createExample(
                alternatives[index],
                `${path}.alternative[${index}]`,
                visitedReferences,
            )

            if (value !== undefined) {
                return value
            }
        }

        if (hasOwn(schemaValue, 'const')) {
            return schemaValue.const
        }

        if (hasOwn(schemaValue, 'default')) {
            return schemaValue.default
        }

        if (
            Array.isArray(schemaValue.enum) &&
            schemaValue.enum.length > 0
        ) {
            return schemaValue.enum[0]
        }

        const type =
            this.getPrimaryType(schemaValue)

        const primitiveExample =
            this.createPrimitiveExample(
                schemaValue,
                type,
            )

        if (primitiveExample !== undefined) {
            return primitiveExample
        }

        if (
            type === 'array' ||
            isObject(schemaValue.items)
        ) {
            const itemExample =
                this.createExample(
                    schemaValue.items,
                    `${path}[0]`,
                    visitedReferences,
                )

            return itemExample === undefined
                ? undefined
                : [itemExample]
        }

        const properties = isObject(
            schemaValue.properties,
        )
            ? schemaValue.properties
            : undefined

        if (
            type === 'object' ||
            properties !== undefined
        ) {
            const entries: Array<
                readonly [string, unknown]
            > = []

            for (const [
                propertyName,
                propertySchema,
            ] of Object.entries(
                properties ?? {},
            )) {
                const value = this.createExample(
                    propertySchema,
                    `${path}.${propertyName}`,
                    visitedReferences,
                )

                if (value !== undefined) {
                    entries.push([
                        propertyName,
                        value,
                    ])
                }
            }

            return entries.length > 0
                ? Object.fromEntries(entries)
                : undefined
        }

        return undefined
    }

    private createPrimitiveExample(
        schemaValue: JsonObject,
        type: string | undefined,
    ): string | number | boolean | null | undefined {
        const format =
            typeof schemaValue.format === 'string'
                ? schemaValue.format.toLowerCase()
                : undefined

        switch (format) {
            case 'uuid':
                return '00000000-0000-4000-8000-000000000000'

            case 'date':
                return '2026-01-01'

            case 'date-time':
                return '2026-01-01T00:00:00.000Z'

            case 'email':
                return 'example@example.com'

            case 'uri':
            case 'url':
                return 'https://example.com'

            case 'hostname':
                return 'example.com'

            case 'ipv4':
                return '192.0.2.1'

            case 'ipv6':
                return '2001:db8::1'

            case 'byte':
                return 'ZXhhbXBsZQ=='

            case 'binary':
                return 'example.bin'

            case 'password':
                return 'example-password'
        }

        if (type === 'string') {
            return 'example'
        }

        if (
            type === 'integer' ||
            type === 'number'
        ) {
            if (
                typeof schemaValue.minimum === 'number'
            ) {
                return schemaValue.minimum
            }

            if (
                typeof schemaValue.exclusiveMinimum === 'number'
            ) {
                return schemaValue.exclusiveMinimum + 1
            }

            return 0
        }

        if (type === 'boolean') {
            return false
        }

        if (
            type === 'null' ||
            (schemaValue.nullable === true &&
                type === undefined)
        ) {
            return null
        }

        return undefined
    }

    private validateExample(
        value: unknown,
        schemaValue: JsonObject,
        path: string,
        visitedReferences = new Set<string>(),
    ): void {
        if (isReference(schemaValue)) {
            if (
                visitedReferences.has(
                    schemaValue.$ref,
                )
            ) {
                return
            }

            const resolved =
                this.resolveReference(
                    schemaValue.$ref,
                )

            if (!resolved) return

            const nextVisited = new Set(
                visitedReferences,
            )

            nextVisited.add(schemaValue.$ref)

            this.validateExample(
                value,
                resolved,
                path,
                nextVisited,
            )

            return
        }

        const types =
            this.getTypes(schemaValue)

        if (
            value === null &&
            (schemaValue.nullable === true ||
                types.includes('null'))
        ) {
            return
        }

        if (Array.isArray(schemaValue.allOf)) {
            for (const schema of schemaValue.allOf) {
                if (!isObject(schema)) continue

                this.validateExample(
                    value,
                    schema,
                    path,
                    visitedReferences,
                )
            }
        }

        const alternatives = [
            ...(Array.isArray(schemaValue.oneOf)
                ? schemaValue.oneOf
                : []),
            ...(Array.isArray(schemaValue.anyOf)
                ? schemaValue.anyOf
                : []),
        ].filter(isObject)

        if (alternatives.length > 0) {
            const matchesAlternative =
                alternatives.some((schema) => {
                    try {
                        this.validateExample(
                            value,
                            schema,
                            path,
                            visitedReferences,
                        )

                        return true
                    } catch {
                        return false
                    }
                })

            if (!matchesAlternative) {
                throw new Error(
                    `Invalid example at "${path}": value does not match oneOf/anyOf.`,
                )
            }

            return
        }

        if (
            types.length > 0 &&
            !types.some((type) =>
                this.matchesType(value, type),
            )
        ) {
            throw new Error(
                `Invalid example at "${path}": expected ${types.join(
                    ' | ',
                )}, received ${this.describeValue(
                    value,
                )}.`,
            )
        }

        if (
            Array.isArray(schemaValue.enum) &&
            !schemaValue.enum.some((item) =>
                deepEqual(item, value),
            )
        ) {
            throw new Error(
                `Invalid example at "${path}": value is not included in enum.`,
            )
        }

        if (
            Array.isArray(value) &&
            isObject(schemaValue.items)
        ) {
            value.forEach((item, index) => {
                this.validateExample(
                    item,
                    schemaValue.items as JsonObject,
                    `${path}[${index}]`,
                    visitedReferences,
                )
            })

            return
        }

        if (!isObject(value)) {
            return
        }

        const properties = isObject(
            schemaValue.properties,
        )
            ? schemaValue.properties
            : {}

        for (const [key, propertyValue] of Object.entries(
            value,
        )) {
            const propertySchema =
                properties[key]

            if (isObject(propertySchema)) {
                this.validateExample(
                    propertyValue,
                    propertySchema,
                    `${path}.${key}`,
                    visitedReferences,
                )

                continue
            }

            if (
                isObject(
                    schemaValue.additionalProperties,
                )
            ) {
                this.validateExample(
                    propertyValue,
                    schemaValue.additionalProperties,
                    `${path}.${key}`,
                    visitedReferences,
                )
            }
        }
    }

    private getTypes(
        schema: JsonObject,
    ): string[] {
        if (Array.isArray(schema.type)) {
            return schema.type.filter(
                (type): type is string =>
                    typeof type === 'string',
            )
        }

        if (typeof schema.type === 'string') {
            return [schema.type]
        }

        if (
            isObject(schema.properties) ||
            hasOwn(
                schema,
                'additionalProperties',
            )
        ) {
            return ['object']
        }

        if (isObject(schema.items)) {
            return ['array']
        }

        return []
    }

    private getPrimaryType(
        schema: JsonObject,
    ): string | undefined {
        return this.getTypes(schema).find(
            (type) => type !== 'null',
        )
    }

    private matchesType(
        value: unknown,
        type: string,
    ): boolean {
        switch (type) {
            case 'null':
                return value === null

            case 'string':
                return typeof value === 'string'

            case 'number':
                return (
                    typeof value === 'number' &&
                    Number.isFinite(value)
                )

            case 'integer':
                return (
                    typeof value === 'number' &&
                    Number.isInteger(value)
                )

            case 'boolean':
                return typeof value === 'boolean'

            case 'array':
                return Array.isArray(value)

            case 'object':
                return isObject(value)

            default:
                return true
        }
    }

    private resolveReference(
        reference: string,
    ): JsonObject | undefined {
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
                this.document,
            )

        return isObject(resolved)
            ? resolved
            : undefined
    }

    private assertValidIdentifier(
        schemaName: string,
    ): void {
        if (
            IDENTIFIER_PATTERN.test(schemaName)
        ) {
            return
        }

        throw new Error(
            `Schema name "${schemaName}" is not a valid TypeScript identifier.`,
        )
    }

    private describeValue(
        value: unknown,
    ): string {
        if (value === null) return 'null'
        if (Array.isArray(value)) return 'array'
        if (isObject(value)) return 'object'

        return typeof value
    }

    private render(
        examples: GeneratedExample[],
    ): string {
        const constants = examples
            .map(
                ({
                    schemaName,
                    exportName,
                    value,
                }) => `export const ${exportName} = ${JSON.stringify(
                    value,
                    null,
                    2,
                )} satisfies Models.${schemaName};`,
            )
            .join('\n\n')

        const mapEntries = examples
            .map(
                ({ schemaName, exportName }) =>
                    `  ${JSON.stringify(
                        schemaName,
                    )}: ${exportName},`,
            )
            .join('\n')

        return `/* eslint-disable */
/**
 * Auto-generated from Swagger/OpenAPI examples.
 * Do not edit manually.
 */

import type * as Models from ${JSON.stringify(
            this.options.modelsImportPath,
        )};

${constants}
`
        // export const openApiExamples = {
        // ${mapEntries}
        // } as const;
    }
}

const main = async (): Promise<void> => {
    const [
        source,
        outputPath = './src/examples.ts',
        modelsImportPath = './raktoSetuAPI.schemas.js',
    ] = process.argv.slice(2)

    if (!source) {
        throw new Error(
            [
                'Missing OpenAPI source.',
                '',
                'Usage:',
                'bun scripts/generate-openapi-examples.ts <source> [output] [models-import-path]',
            ].join('\n'),
        )
    }

    const generator =
        new OpenApiExampleGenerator({
            source,
            outputPath,
            modelsImportPath,
        })

    await generator.generate()
}

main().catch((error: unknown) => {
    const message =
        error instanceof Error
            ? error.message
            : String(error)

    console.error(
        `Failed to generate OpenAPI examples:\n${message}`,
    )

    process.exitCode = 1
})
