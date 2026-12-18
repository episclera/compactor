import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

/**
 * Sidebar ordered by what a new user needs first. Split into meaningful sections — never a flat
 * list. Ids map to files under docs/.
 */
const sidebars: SidebarsConfig = {
  docsSidebar: [
    'getting-started',
    {
      type: 'category',
      label: 'Guides',
      items: [
        'guides/text-and-bytes',
        'guides/output-and-dictionaries',
        'guides/compression-levels',
        'guides/large-files-and-streams',
        'guides/errors',
        'guides/untrusted-input',
      ],
    },
    'cli',
    'api-reference',
    {
      type: 'category',
      label: 'Under the Hood',
      items: ['how-it-works', 'format'],
    },
    'faq',
    {
      type: 'category',
      label: 'More',
      items: ['contributing', 'brandbook', 'team'],
    },
  ],
};

export default sidebars;
