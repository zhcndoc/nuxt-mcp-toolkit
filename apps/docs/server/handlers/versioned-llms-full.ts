// `/<version>/llms-full.txt`: what nuxt-llms' `/llms-full.txt` does, with that version's pages only.
export default defineEventHandler(async (event) => {
  const version = getDocsVersion(getRequestURL(event).pathname)!
  const contents: string[] = []
  if (version.prerelease) {
    contents.push(`> 这是 ${version.label} 测试版文档（\`@nuxtjs/mcp-toolkit@${version.distTag}\`）。测试期间 API 仍有可能变化。稳定版文档见 ${useRuntimeConfig(event).llms.domain}/${DEFAULT_DOCS_VERSION.slug}/llms-full.txt。`)
  }
  await useNitroApp().hooks.callHook('llms:generate:full', event, {
    domain: useRuntimeConfig(event).llms.domain,
    sections: [{ title: version.label, contentCollection: version.collection }],
  }, contents)
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  return contents.join('\n\n')
})
