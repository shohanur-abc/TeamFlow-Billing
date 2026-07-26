import { defineConfig } from 'orval'

const SPEC_URL =
  process.env.API_DOCS_URL ?? 'http://localhost:5000/api/docs-json'

export default defineConfig({
  teamFlowBillingAPI: {
    input: {
      target: SPEC_URL,
      override: {
        transformer: './scripts/openapi-transformer.ts',
      },
    },
    output: {
      target: './src/modules/teamFlowBillingAPI.ts',
      client: 'react-query',
      httpClient: 'fetch',
      mode: 'tags',
      formatter: 'prettier',
      clean: true,
      override: {
        useDates: false,
        fetch: {
          includeHttpResponseReturnType: false,
        },
        mutator: {
          path: './src/fetcher.ts',
          name: 'fetcher',
        },
      },
    },
    hooks: {
      afterAllFilesWrite: {
        command: `bash scripts/postgenerate.sh "${SPEC_URL}"`,
        injectGeneratedDirsAndFiles: false,
      },
    },
  },
})
