import { describe, expect, it } from 'vitest';
import { resolveLaunchOpts } from '../../src/options.js';

describe('resolveLaunchOpts', () => {
  it('returns empty options when nothing is set', () => {
    const r = resolveLaunchOpts({});
    expect(r.launchOptions).toEqual({});
    expect(r.persistentDir).toBeUndefined();
    expect(r.wantsContext).toBe(false);
  });

  it('maps proxy / humanize / fingerprint flags', () => {
    const r = resolveLaunchOpts({
      proxy: 'http://x:y@host:8080',
      humanize: true,
      humanizePreset: 'careful',
      fingerprint: '12345',
      platform: 'windows',
    });
    expect(r.launchOptions.proxy).toBe('http://x:y@host:8080');
    expect(r.launchOptions.humanize).toBe(true);
    expect(r.launchOptions.humanPreset).toBe('careful');
    expect(r.launchOptions.args).toContain('--fingerprint=12345');
    expect(r.launchOptions.args).toContain('--fingerprint-platform=windows');
  });

  it('parses viewport and screen', () => {
    const r = resolveLaunchOpts({ viewport: '1920x1080', screen: '2560x1440' });
    expect(r.launchOptions).not.toHaveProperty('viewport');
    expect(r.launchOptions.args).toContain('--window-size=1920,1080');
    expect(r.launchOptions.args).toContain('--fingerprint-screen-width=2560');
    expect(r.launchOptions.args).toContain('--fingerprint-screen-height=1440');
  });

  it('rejects presets not supported by the installed SDK', () => {
    expect(() => resolveLaunchOpts({ humanizePreset: 'fast' })).toThrow(/--humanize-preset/);
  });

  it('parses humanize-config JSON', () => {
    const r = resolveLaunchOpts({ humanize: true, humanizeConfig: '{"typing_delay":120}' });
    expect(r.launchOptions.humanConfig).toEqual({ typing_delay: 120 });
  });

  it('rejects invalid extra-args', () => {
    expect(() => resolveLaunchOpts({ extraArgs: '"not-an-array"' })).toThrow(/JSON array of strings/);
  });

  it.each(['not-a-viewport', '0x720', '1024x0', '99999999999999999x1'])('rejects invalid viewport %s', (viewport) => {
    expect(() => resolveLaunchOpts({ viewport })).toThrow(/Invalid viewport/);
  });

  it.each(['--window-size=800,600', '--start-maximized'])('rejects --viewport with %s', (arg) => {
    expect(() => resolveLaunchOpts({ viewport: '1280x720', extraArgs: JSON.stringify([arg]) })).toThrow(/--viewport/);
  });

  it('flags context-mode when context-level opts set', () => {
    expect(resolveLaunchOpts({ userAgent: 'X' }).wantsContext).toBe(true);
    expect(resolveLaunchOpts({ storageState: '/x.json' }).wantsContext).toBe(true);
  });

  it('returns persistentDir when --persistent given', () => {
    const r = resolveLaunchOpts({ persistent: '/profile' });
    expect(r.persistentDir).toBe('/profile');
    expect(r.wantsContext).toBe(true);
  });

  it('nests extra-headers, permissions, and storage-state under contextOptions', () => {
    // cloakbrowser's LaunchContextOptions has no top-level extraHTTPHeaders/
    // permissions/storageState fields — they're silently dropped unless
    // nested under `contextOptions` (confirmed empirically against a real
    // cloakbrowser 0.5.10 launchContext() call).
    const r = resolveLaunchOpts({
      extraHeaders: '{"X-Test":"1"}',
      permissions: '["geolocation"]',
      storageState: '/tmp/state.json',
    });
    const contextOptions = r.launchOptions.contextOptions as Record<string, unknown>;
    expect(contextOptions.extraHTTPHeaders).toEqual({ 'X-Test': '1' });
    expect(contextOptions.permissions).toEqual(['geolocation']);
    expect(contextOptions.storageState).toBe('/tmp/state.json');
    expect(r.launchOptions.extraHTTPHeaders).toBeUndefined();
    expect(r.launchOptions.permissions).toBeUndefined();
    expect(r.launchOptions.storageState).toBeUndefined();
  });

  it('nests slow-mo, timeout, and channel under launchOptions (raw Playwright passthrough)', () => {
    // Same issue: cloakbrowser's LaunchOptions has no top-level slowMo/
    // timeout/channel fields. Confirmed empirically: top-level slowMo is a
    // silent no-op, nested under `launchOptions` it actually delays actions.
    const r = resolveLaunchOpts({ slowMo: '300', timeout: '5000', channel: 'chrome' });
    const nested = r.launchOptions.launchOptions as Record<string, unknown>;
    expect(nested.slowMo).toBe(300);
    expect(nested.timeout).toBe(5000);
    expect(nested.channel).toBe('chrome');
    expect(r.launchOptions.slowMo).toBeUndefined();
    expect(r.launchOptions.timeout).toBeUndefined();
    expect(r.launchOptions.channel).toBeUndefined();
  });

  it('maps license-key and browser-version', () => {
    const r = resolveLaunchOpts({
      licenseKey: 'sk-xxxx',
      browserVersion: '148.0.7778.215.5',
    });
    expect(r.launchOptions.licenseKey).toBe('sk-xxxx');
    expect(r.launchOptions.browserVersion).toBe('148.0.7778.215.5');
  });

  it('maps release-channel preview/stable', () => {
    expect(resolveLaunchOpts({ releaseChannel: 'preview' }).launchOptions.releaseChannel).toBe('preview');
    expect(resolveLaunchOpts({ releaseChannel: 'stable' }).launchOptions.releaseChannel).toBe('stable');
  });

  it('rejects invalid release-channel', () => {
    expect(() =>
      resolveLaunchOpts({ releaseChannel: 'nightly' as unknown as 'preview' })
    ).toThrow(/stable.*preview/);
  });

  it('maps light/dark color schemes and flags context mode', () => {
    expect(resolveLaunchOpts({ colorScheme: 'dark' }).launchOptions.colorScheme).toBe('dark');
    expect(resolveLaunchOpts({ colorScheme: 'light' }).launchOptions.colorScheme).toBe('light');
    expect(resolveLaunchOpts({ colorScheme: 'dark' }).wantsContext).toBe(true);
  });

  it('rejects --color-scheme=no-preference with UNSUPPORTED_OPERATION (Chromium removed no-preference)', () => {
    // CSS removed prefers-color-scheme: no-preference; Chromium reports 'light'
    // for it, so Playwright's colorScheme: 'no-preference' is a silent alias.
    try {
      resolveLaunchOpts({ colorScheme: 'no-preference' });
      expect.unreachable('should have thrown');
    } catch (e: unknown) {
      const err = e as { code?: string; message?: string };
      expect(err.code).toBe('UNSUPPORTED_OPERATION');
      expect(err.message).toContain('--color-scheme=no-preference');
      expect(err.message).toContain('no-preference');
    }
  });

  it('rejects --extension with UNSUPPORTED_OPERATION (Chromium 137+ removed side-loading)', () => {
    // Verified against cloakbrowser Chromium 146 AND stock Chrome: --load-extension
    // reaches the browser process but extensions never load, headful or not.
    try {
      resolveLaunchOpts({ extensions: ['/tmp/any-ext'] });
      expect.unreachable('should have thrown');
    } catch (e: unknown) {
      const err = e as { code?: string; message?: string };
      expect(err.code).toBe('UNSUPPORTED_OPERATION');
      expect(err.message).toContain('--load-extension');
    }
  });

  it('emits --fingerprint-noise=false only when explicitly disabled', () => {
    expect(resolveLaunchOpts({ fingerprintNoise: false }).launchOptions.args).toContain(
      '--fingerprint-noise=false'
    );
    // Default / not-passed: no flag
    expect(resolveLaunchOpts({}).launchOptions.args).toBeUndefined();
    expect(resolveLaunchOpts({ fingerprintNoise: true }).launchOptions.args).toBeUndefined();
  });

  it('emits --fingerprint-allow-3p-cookies when enabled', () => {
    expect(
      resolveLaunchOpts({ fingerprintAllow3pCookies: true }).launchOptions.args
    ).toContain('--fingerprint-allow-3p-cookies');
    expect(resolveLaunchOpts({ fingerprintAllow3pCookies: false }).launchOptions.args).toBeUndefined();
  });
});
