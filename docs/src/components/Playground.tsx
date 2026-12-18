import { useMemo, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  compress,
  decompress,
  inspect,
  isCompactorError,
  type CompressionLevel,
  type DictionaryName,
} from '@compactor/core';
import styles from './Playground.module.css';

const SAMPLE = JSON.stringify(
  {
    users: [
      { id: 1, name: 'Ada Lovelace', role: 'admin', active: true },
      { id: 2, name: 'Alan Turing', role: 'editor', active: true },
      { id: 3, name: 'Grace Hopper', role: 'editor', active: false },
      { id: 4, name: 'Claude Shannon', role: 'viewer', active: true },
    ],
  },
  null,
  2,
);

type Mode = 'compress' | 'decompress';

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Live, in-browser demo of @compactor/core — the real library, running on this page. */
export default function Playground(): ReactNode {
  const [mode, setMode] = useState<Mode>('compress');
  const [input, setInput] = useState(SAMPLE);
  const [value, setValue] = useState('');
  const [dictionary, setDictionary] = useState<DictionaryName>('default');
  const [level, setLevel] = useState<CompressionLevel>(6);
  const [copied, setCopied] = useState(false);

  const compressed = useMemo(() => {
    try {
      const output = compress(input, { dictionary, level });
      const info = inspect(output);
      return { output, info, error: undefined };
    } catch (error) {
      return {
        output: '',
        info: undefined,
        error: isCompactorError(error) ? error.message : String(error),
      };
    }
  }, [input, dictionary, level]);

  const restored = useMemo(() => {
    if (value.trim() === '') return undefined;
    try {
      const result = decompress(value);
      return typeof result === 'string'
        ? { text: result, error: undefined }
        : { text: `(${result.length} bytes of binary data)`, error: undefined };
    } catch (error) {
      return {
        text: undefined,
        error: isCompactorError(error) ? `${error.code}: ${error.message}` : String(error),
      };
    }
  }, [value]);

  const copy = async (): Promise<void> => {
    await navigator.clipboard?.writeText(compressed.output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const originalBytes = byteLength(input);
  const ratio =
    compressed.info && originalBytes > 0 ? compressed.output.length / originalBytes : undefined;

  return (
    // The same tab markup Docusaurus's <Tabs> renders, so the playground is styled exactly like the
    // tabbed code cards (see `.tabs-container` in src/css/custom.css).
    <div className={clsx('tabs-container', styles.playground)}>
      <ul className="tabs" role="tablist">
        {(['compress', 'decompress'] as const).map((m) => (
          <li
            key={m}
            role="tab"
            tabIndex={mode === m ? 0 : -1}
            aria-selected={mode === m}
            className={clsx('tabs__item', mode === m && 'tabs__item--active')}
            onClick={() => setMode(m)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') setMode(m);
            }}
          >
            {m === 'compress' ? 'Compress' : 'Decompress'}
          </li>
        ))}
      </ul>

      {mode === 'compress' ? (
        <div className={styles.body}>
          <label className={styles.label} htmlFor="cp-input">
            Your text
          </label>
          <textarea
            id="cp-input"
            className={styles.textarea}
            value={input}
            spellCheck={false}
            onChange={(event) => setInput(event.target.value)}
            rows={8}
          />
          <div className={styles.controls}>
            <label>
              Dictionary{' '}
              <select
                value={dictionary}
                onChange={(event) => setDictionary(event.target.value as DictionaryName)}
              >
                <option value="default">default (94 symbols)</option>
                <option value="url-safe">url-safe (66 symbols)</option>
              </select>
            </label>
            <label>
              Level {level}{' '}
              <input
                type="range"
                min={1}
                max={9}
                value={level}
                onChange={(event) => setLevel(Number(event.target.value) as CompressionLevel)}
              />
            </label>
          </div>

          <div className={styles.labelRow}>
            <span className={styles.label}>Compressed value</span>
            <button
              type="button"
              className={styles.copy}
              onClick={copy}
              disabled={!compressed.output}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          {compressed.error ? (
            <p className={styles.error}>{compressed.error}</p>
          ) : (
            <pre className={styles.output}>{compressed.output}</pre>
          )}
          <div className={styles.stats}>
            <span>
              <strong>{originalBytes.toLocaleString()}</strong> bytes in
            </span>
            <span>
              <strong>{compressed.output.length.toLocaleString()}</strong> characters out
            </span>
            {ratio !== undefined && (
              <span className={ratio < 1 ? styles.good : styles.neutral}>
                <strong>{(ratio * 100).toFixed(1)}%</strong> of the original
              </span>
            )}
          </div>
          {ratio !== undefined && ratio >= 1 && (
            <p className={styles.hint}>
              Short or random text can't get smaller — no lossless method can shrink everything. Try
              something longer or more repetitive.
            </p>
          )}
        </div>
      ) : (
        <div className={styles.body}>
          <label className={styles.label} htmlFor="cp-value">
            A compressed value
          </label>
          <textarea
            id="cp-value"
            className={styles.textarea}
            value={value}
            spellCheck={false}
            placeholder="Paste a value that starts with C or U"
            onChange={(event) => setValue(event.target.value)}
            rows={4}
          />
          <button
            type="button"
            className={styles.secondary}
            onClick={() => setValue(compressed.output)}
          >
            Use the value from the Compress tab
          </button>
          <span className={styles.label}>Original</span>
          {restored?.error ? (
            <p className={styles.error}>{restored.error}</p>
          ) : (
            <pre className={styles.output}>{restored?.text ?? ''}</pre>
          )}
        </div>
      )}
    </div>
  );
}
