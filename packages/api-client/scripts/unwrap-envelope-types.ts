import { Project, SyntaxKind } from 'ts-morph'

/**
 * Defensive post-generation pass for APIs that still expose envelope model
 * names after the OpenAPI transformer has run. In the normal path the
 * transformer already replaces successful envelope schemas with `data`, so
 * this script intentionally leaves ordinary response models untouched.
 */
const project = new Project()
project.addSourceFilesAtPaths('./src/modules/**/*.ts')

for (const file of project.getSourceFiles()) {
  for (const declaration of file.getVariableDeclarations()) {
    const functionExpression = declaration.getInitializerIfKind(SyntaxKind.ArrowFunction)
    if (!functionExpression) continue

    const returnType = functionExpression.getReturnTypeNode()
    const returnTypeText = returnType?.getText()
    if (!returnTypeText?.startsWith('Promise<')) continue

    const innerType = returnTypeText.slice('Promise<'.length, -1)
    if (!/Envelope(Response)?$/.test(innerType)) continue
    if (innerType.includes("['data']")) continue
    if (!functionExpression.getBodyText().includes(`fetcher<${innerType}>(`)) continue

    if (returnType) {
      returnType.replaceWithText(`Promise<${innerType}['data']>`)
    }
  }
}

project.saveSync()
