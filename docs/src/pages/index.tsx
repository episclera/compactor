import type { ReactNode } from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import CodeBlock from '@theme/CodeBlock';
import Layout from '@theme/Layout';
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
    icon: 'M4 7h16M4 12h10M4 17h6',
    title: 'Paste-safe Text Output',
    body: 'Compressed values are made of letters, digits and keyboard symbols only — store them in a text column, a JSON field, a URL or a chat message. Prefer bytes? One option.',
    to: '/docs/guides/output-and-dictionaries',
    cta: 'Text or bytes',
  },
  {
    icon: 'M12 3l8 4v6c0 4-3.5 7-8 8-4.5-1-8-4-8-8V7z',
    title: 'Self-describing Values',
    body: 'Every value carries what it needs to be restored: format, method, dictionary, original type and a checksum. decompress() takes the value and nothing else.',
    to: '/docs/getting-started',
    cta: 'Get started',
  },
  {
    icon: 'M3 12h4l3-7 4 14 3-7h4',
    title: 'Real Compression',
    body: 'A dictionary-coded LZ engine with adaptive range coding — at the default level it beats gzip -9 on typical text. Logs, JSON and source code often shrink 3-10×.',
    to: '/docs/how-it-works',
    cta: 'How it works',
  },
  {
    icon: 'M4 6h16v4H4zM4 14h16v4H4z',
    title: 'Streams for Big Files',
    body: 'Compress gigabytes with flat memory using standard Web Streams — in Node.js and in the browser. The streamed output is still a normal Circuit value.',
    to: '/docs/guides/large-files-and-streams',
    cta: 'Stream large files',
  },
  {
    icon: 'M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4',
    title: 'Zero Dependencies',
    body: 'Written from scratch in TypeScript: no runtime dependencies, no native modules, no WebAssembly. Works in Node.js 20+, Deno, Bun and every modern browser.',
    to: '/docs/faq',
    cta: 'Read the FAQ',
  },
  {
    icon: 'M9 12l2 2 4-4M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    title: 'Friendly Errors',
    body: 'Every error has a stable code and a message that says what went wrong and what to do about it — from a typo in an option to a value that was cut off.',
    to: '/docs/guides/errors',
    cta: 'Handle errors',
  },
];

const QUICK_START = `import { compress, decompress } from '@circuit/core';

const value = compress(JSON.stringify(report)); // 'C9Gf…' — plain keyboard symbols
const restored = decompress(value);              // the original string, exactly`;

const CLI = `$ circuit compress words.txt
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
        <div className={styles.install}>
          <code>npm install @circuit/core</code>
        </div>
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

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>At a glance</h2>
          <p className={styles.sectionLead}>Two functions. The value remembers everything else.</p>
          <div className={styles.code}>
            <CodeBlock language="ts">{QUICK_START}</CodeBlock>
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
          <h2 className={styles.sectionTitle}>From the terminal too</h2>
          <p className={styles.sectionLead}>
            <code>@circuit/cli</code> compresses files of any size, pipes and single values. It
            never overwrites without asking and never leaves half-written files behind.
          </p>
          <div className={styles.code}>
            <CodeBlock language="bash">{CLI}</CodeBlock>
          </div>
          <p className={styles.sectionLead}>
            <Link to="/docs/cli">See every command →</Link>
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
          <TeamGrid centered />
          <p className={styles.sectionLead}>
            Want to join them? Circuit is open source and welcomes contributors — see the{' '}
            <Link to="/docs/contributing">Contributing</Link> guide.
          </p>
        </section>
      </main>
    </Layout>
  );
}
