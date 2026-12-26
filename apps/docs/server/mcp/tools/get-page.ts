import { z } from 'zod'
import { queryCollection } from '@nuxt/content/server'

export default defineMcpTool({
  description: `Retrieves the full content and details of a specific documentation page.

WHEN TO USE: Use this tool when you know the EXACT path to a documentation page. Common use cases:
- 用户要求查看特定页面，例如“给我看看入门指南” → /0.x/getting-started/introduction
- User asks about a known topic with a dedicated page
- You found a relevant path from list-pages and want the full content
- User references a specific section or guide they want to read

WHEN NOT TO USE: If you don't know the exact path and need to search/explore, use list-pages first.

WORKFLOW: This tool returns the complete page content including title, description, and full markdown. Use this when you need to provide detailed answers or code examples from specific documentation pages.`,
  inputSchema: z.object({
    path: z.string().describe(`从 list-pages 获取或由用户提供的页面路径（例如 ${versionPath(DEFAULT_DOCS_VERSION, '/getting-started/installation')}）`),
  }),
  handler: async ({ path }) => {
    const event = useEvent()
    const siteUrl = useRuntimeConfig(event).llms.domain

    try {
      const version = getDocsVersion(path)
      if (!version) {
        return {
          content: [{ type: 'text', text: `页面路径应以版本号开头，例如 ${DOCS_VERSIONS.map(v => `/${v.slug}`).join(', ')}` }],
          isError: true,
        }
      }

      const page = await queryCollection(event, version.collection)
        .where('path', '=', path)
        .select('title', 'path', 'description')
        .first()

      if (!page) {
        return {
          content: [{ type: 'text', text: 'Page not found' }],
          isError: true,
        }
      }

      // A relative path stays in-process; an absolute URL built from the request would let its Host pick the server.
      const content = await $fetch<string>(`/raw${page.path}.md`)

      const result = {
        title: page.title,
        path: page.path,
        description: page.description,
        content,
        url: `${siteUrl}${page.path}`,
      }

      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      }
    }
    catch {
      return {
        content: [{ type: 'text', text: 'Failed to get page' }],
        isError: true,
      }
    }
  },
})
