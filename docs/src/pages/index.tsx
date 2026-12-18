import type { ReactNode } from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import CodeBlock from '@theme/CodeBlock';
import Layout from '@theme/Layout';
import TabItem from '@theme/TabItem';
import Tabs from '@theme/Tabs';
import clsx from 'clsx';
import Playground from '@site/src/components/Playground';
import { TeamGrid } from '@site/src/components/TeamGrid';
import styles from './index.module.css';

/** Small stroke icons drawn inline, so the site needs no icon package. */
function Icon({ d }: { d: string }): ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

const FEATURES: { icon: string; title: string; body: ReactNode; to: string; cta: string }[] = [
  {
    icon: 'M3 12h4l3-7 4 14 3-7h4',
    title: 'Smaller, and Safe to Paste',
    body: (
      <>
        Real compression (smaller than <code>gzip -9</code> on typical text) written in plain
        letters, digits and keyboard symbols. Store it in a text column, a JSON field or a URL, or
        ask for compact bytes instead.
      </>
    ),
    to: '/docs/guides/output-and-dictionaries',
    cta: 'Text, bytes and URLs',
  },
  {
    icon: 'M12 3l8 4v6c0 4-3.5 7-8 8-4.5-1-8-4-8-8V7z',
    title: 'Decompress Needs Nothing Else',
    body: (
      <>
        Every value carries its format, settings, original type and a checksum.{' '}
        <code>decompress(value)</code> just works, and a damaged value fails with a clear error
        instead of returning wrong data.
      </>
    ),
    to: '/docs/getting-started',
    cta: 'Get started',
  },
  {
    icon: 'M4 6h16v4H4zM4 14h16v4H4z',
    title: 'Any Size, Anywhere',
    body: 'Stream gigabytes with flat memory, from code or the CLI. Zero dependencies, so the same library runs in Node.js, browsers, workers and at the edge.',
    to: '/docs/guides/large-files-and-streams',
    cta: 'Stream large files',
  },
];

const QUICK_START = `import { compress, decompress, createCompressStream } from '@circuit/core';

// Compress any string (or Uint8Array) into plain keyboard symbols.
const value = compress(JSON.stringify(report)); // 'C9Gf…'

// Restore it: the value says how it was made.
const restored = JSON.parse(decompress(value));

// Big files: stream them with flat memory.
await file.stream().pipeThrough(createCompressStream()).pipeTo(destination);`;

const CLI = `# npm install -g @circuit/cli

$ circuit compress words.txt
words.txt → words.txt.circuit  2.4 MB → 735 KB (30.2%)  431 ms

$ circuit decompress words.txt.circuit -o restored.txt

$ circuit compress --value "hello hello hello hello"
C8^~in~Y{&K)7Nw![Rh|;pM00`;

export default function Home(): ReactNode {
  const { siteConfig } = useDocusaurusContext();
  const description =
    'Circuit is a zero-dependency lossless compression library and CLI for JavaScript and ' +
    'TypeScript: compress text and files into short, paste-safe strings or compact binary, with ' +
    'streaming for large files.';
  return (
    <Layout title="Lossless compression for JavaScript" description={description}>
      <header className={styles.hero}>
        <div className={styles.heroBrand}>
          <img className={styles.heroLogo} src={useBaseUrl('/img/logo.svg')} alt="Circuit logo" />
          <h1 className={styles.heroTitle}>Circuit</h1>
        </div>
        <p className={styles.heroTagline}>{siteConfig.tagline}</p>
        <div className={styles.ctas}>
          <Link className={clsx(styles.cta, styles.ctaPrimary)} to="/docs/getting-started">
            Get Started
          </Link>
          {/* `pathname://` skips the broken-anchor check, which only indexes Markdown headings. */}
          <Link
            className={clsx(styles.cta, styles.ctaSecondary)}
            href="pathname:///circuit/#playground"
          >
            Try it
          </Link>
          <Link
            className={clsx(styles.cta, styles.ctaSecondary)}
            to="https://github.com/episclera/circuit"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </Link>
        </div>
      </header>

      <main>
        <section className={clsx(styles.section, styles.sectionTight)}>
          <div className={styles.featureGrid}>
            {FEATURES.map((f) => (
              <div key={f.title} className={styles.feature}>
                <span className={styles.featureIcon}>
                  <Icon d={f.icon} />
                </span>
                <div className={styles.featureTitle}>{f.title}</div>
                <p className={styles.featureBody}>{f.body}</p>
                <Link className={styles.featureLink} to={f.to}>
                  {f.cta} →
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section id="playground" className={styles.section}>
          <h2 className={styles.sectionTitle}>Playground</h2>
          <p className={styles.sectionLead}>
            This is the real library, running in your browser. Type, paste, change the level —
            nothing leaves this page.
          </p>
          <div className={styles.playground}>
            <Playground />
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Use it</h2>
          <p className={styles.sectionLead}>
            From your code or from the terminal. Both read and write the same values.
          </p>
          <div className={styles.code}>
            <Tabs groupId="circuit-usage">
              <TabItem value="code" label="Code" default>
                <CodeBlock language="ts">{QUICK_START}</CodeBlock>
              </TabItem>
              <TabItem value="cli" label="CLI">
                <CodeBlock language="bash">{CLI}</CodeBlock>
              </TabItem>
            </Tabs>
          </div>
          <p className={styles.sectionLead}>
            <Link to="/docs/getting-started">Getting started</Link> ·{' '}
            <Link to="/docs/cli">Every CLI command</Link>
          </p>
        </section>

        <section id="license" className={styles.section}>
          <h2 className={styles.sectionTitle}>License</h2>
          <p className={styles.sectionLead}>
            Circuit is <strong>absolutely free</strong> — open source under the MIT license.
            Commercial use permitted, no license fee, no obligations. Use it in anything, forever.
          </p>
        </section>

        <section id="team" className={styles.section}>
          <h2 className={styles.sectionTitle}>Team</h2>
          <p className={styles.sectionLead}>The people who build Circuit.</p>
          <TeamGrid />
          <p className={styles.sectionLead}>
            Want to join them? Circuit is open source and welcomes contributors — see the{' '}
            <Link to="/docs/contributing">Contributing</Link> guide.
          </p>
        </section>
      </main>
    </Layout>
  );
}
