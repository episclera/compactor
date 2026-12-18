import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import sidebars from './sidebars.ts';

const REPO_URL = 'https://github.com/episclera/circuit';
const SITE_URL = 'https://episclera.github.io/circuit/';
const TAGLINE =
  'Lossless compression that turns any text or file into a short, self-describing string of plain keyboard symbols. Zero dependencies.';

// --- Footer "Docs" column, derived from the left sidebar ---------------------------------
// One link per top-level section/page of the docs sidebar, so adding a page to `sidebars.ts`
// surfaces it in the footer too. Categories link to their first child doc.
type SidebarEntry =
  | string
  | {
      type?: string;
      id?: string;
      label?: string;
      link?: { type?: string; id?: string };
      items?: SidebarEntry[];
    };

const LABEL_ACRONYMS = new Set(['api', 'cli', 'faq']);

function humanizeDocId(id: string): string {
  const last = id.split('/').pop() ?? id;
  return last
    .split('-')
    .map((w) => (LABEL_ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function firstDocId(entry: SidebarEntry): string | undefined {
  if (typeof entry === 'string') return entry;
  if (entry.type === 'doc' && entry.id) return entry.id;
  if (entry.link?.type === 'doc' && entry.link.id) return entry.link.id;
  for (const child of entry.items ?? []) {
    const found = firstDocId(child);
    if (found) return found;
  }
  return undefined;
}

function footerDocsItems(): Array<{ label: string; to: string }> {
  const top = (sidebars.docsSidebar ?? []) as SidebarEntry[];
  return top.flatMap((entry) => {
    const id = firstDocId(entry);
    if (!id) return [];
    const label =
      typeof entry === 'string' ? humanizeDocId(entry) : (entry.label ?? humanizeDocId(id));
    return [{ label, to: `/docs/${id}` }];
  });
}

const config: Config = {
  title: 'Circuit',
  tagline: TAGLINE,
  favicon: 'img/favicon.svg',

  // GitHub Pages deployment.
  url: 'https://episclera.github.io',
  baseUrl: '/circuit/',
  organizationName: 'episclera',
  projectName: 'circuit',
  trailingSlash: false,

  onBrokenLinks: 'warn',
  onBrokenAnchors: 'warn',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  // Structured data (JSON-LD) for rich search results.
  headTags: [
    {
      tagName: 'script',
      attributes: { type: 'application/ld+json' },
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Circuit',
        url: SITE_URL,
        description: TAGLINE,
      }),
    },
    {
      tagName: 'script',
      attributes: { type: 'application/ld+json' },
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Circuit',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Node.js, browsers',
        description:
          'A zero-dependency lossless compression library and CLI for JavaScript and TypeScript. Compresses text and files into short, paste-safe strings or compact binary, with streaming for large files.',
        url: SITE_URL,
        codeRepository: REPO_URL,
        license: 'https://opensource.org/licenses/MIT',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        author: { '@type': 'Organization', name: 'episclera', url: 'https://github.com/episclera' },
      }),
    },
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          editUrl: `${REPO_URL}/tree/main/docs/`,
        },
        blog: {
          showReadingTime: true,
          blogTitle: 'Circuit Blog',
          blogDescription: 'News, design notes and deep dives from the Circuit team.',
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          editUrl: `${REPO_URL}/tree/main/docs/`,
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/social-card.png',
    metadata: [
      {
        name: 'keywords',
        content:
          'circuit, compression, compress, decompress, lossless, javascript compression, ' +
          'typescript compression, string compression, url-safe compression, base94, lz77, ' +
          'range coder, zero dependencies, streaming compression, node.js, browser, cli',
      },
      { property: 'og:type', content: 'website' },
    ],
    colorMode: {
      defaultMode: 'light',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Circuit',
      logo: {
        alt: 'Circuit',
        src: 'img/logo.svg',
      },
      items: [
        { type: 'docSidebar', sidebarId: 'docsSidebar', position: 'right', label: 'Docs' },
        { to: '/docs/api-reference', label: 'API Reference', position: 'right' },
        { to: '/docs/cli', label: 'CLI', position: 'right' },
        { to: '/blog', label: 'Blog', position: 'right' },
        {
          href: REPO_URL,
          label: 'GitHub',
          position: 'right',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
      ],
    },
    footer: {
      style: 'light',
      links: [
        {
          title: 'Docs',
          items: footerDocsItems(),
        },
        {
          title: 'Community',
          items: [
            { label: 'Blog', to: '/blog' },
            { label: 'GitHub', href: REPO_URL, target: '_blank', rel: 'noopener noreferrer' },
            { label: 'Contributing', to: '/docs/contributing' },
            {
              label: 'Changelog',
              href: `${REPO_URL}/blob/main/CHANGELOG.md`,
              target: '_blank',
              rel: 'noopener noreferrer',
            },
          ],
        },
        {
          title: 'Team & Brand',
          items: [
            { label: 'Team', to: '/docs/team' },
            { label: 'Brandbook', to: '/docs/brandbook' },
            // `pathname://` skips Docusaurus link checking: the anchor lives on a React page.
            { label: 'License', href: 'pathname:///circuit/#license' },
          ],
        },
      ],
      copyright: `Free and open source. Commercial use permitted. No license fee, no obligations. (MIT)<br/>Created by <a href="/circuit/docs/team">Gheorghe Gherciu</a>. © ${new Date().getFullYear()} Circuit.`,
    },
    prism: {
      theme: prismThemes.oneLight,
      darkTheme: prismThemes.oneDark,
      additionalLanguages: ['bash', 'json'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
