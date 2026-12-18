import { describe, expect, it } from 'vitest';
import { loadCloakBrowser } from '../../src/browser.js';
import { resolveLaunchOpts } from '../../src/options.js';

describe('installed CloakBrowser SDK', () => {
  it('exposes the launch and binary APIs used by the CLI', async () => {
    const sdk = await loadCloakBrowser();
    for (const name of ['launch', 'launchContext', 'launchPersistentContext', 'ensureBinary', 'binaryInfo', 'clearCache'] as const) {
      expect(sdk[name]).toBeTypeOf('function');
    }
    expect(sdk.binaryInfo().installed).toBeTypeOf('boolean');
  });

  it.each([undefined, '/profile'])('accepts window sizing with persistent=%s', async (persistent) => {
    const sdk = await loadCloakBrowser();
    const resolved = resolveLaunchOpts({ viewport: '1280x720', persistent, extraArgs: '["--mute-audio"]' });
    expect(resolved.wantsContext).toBe(true);
    expect(resolved.launchOptions.args).toEqual(['--mute-audio', '--window-size=1280,720']);
    // Real synchronous SDK validation; no license, network or binary required.
    expect(sdk.buildContextOptions(resolved.launchOptions).viewport).toBeNull();
  });
});

describe('Proxy forwarding (runtime)', () => {
  it('passes proxy string through in launchOptions', () => {
    const r = resolveLaunchOpts({ proxy: 'http://user:pass@host:8080' });
    expect(r.launchOptions.proxy).toBe('http://user:pass@host:8080');
  });

  it('passes socks5 proxy through unchanged', () => {
    const r = resolveLaunchOpts({ proxy: 'socks5://user:pass@host:1080' });
    expect(r.launchOptions.proxy).toBe('socks5://user:pass@host:1080');
  });

  it('passes proxy without credentials', () => {
    const r = resolveLaunchOpts({ proxy: 'http://proxy.example.com:3128' });
    expect(r.launchOptions.proxy).toBe('http://proxy.example.com:3128');
  });
});
