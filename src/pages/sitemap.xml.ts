import { site } from '../site.json'
import { type Name, PATHS } from '../text.ts'

export const GET = () => {
  const urls = (Object.keys(PATHS.en) as Name[]).flatMap((page) =>
    (['en', 'es'] as const).map((lang) => {
      const others = (['en', 'es'] as const).map((other) => `<xhtml:link rel="alternate" hreflang="${other}" href="${site}${PATHS[other][page]}"/>`)
      return `<url><loc>${site}${PATHS[lang][page]}</loc>${others.join('')}</url>`
    }),
  )
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>\n`)
}
