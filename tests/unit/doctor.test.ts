import { describe, expect, it } from 'vitest';
import { isPlaywrightSupported, readPackageVersion } from '../../src/commands/doctor.js';

describe('isPlaywrightSupported', () => {
  it('accepts the range cloakbrowser 0.7.3 declares', () => {
    expect(isPlaywrightSupported('1.53.0')).toBe(true);
    expect(isPlaywrightSupported('1.60.0')).toBe(true);
    expect(isPlaywrightSupported('1.65.2')).toBe(true);
  });

  it('rejects versions outside >=1.53.0 <1.66.0', () => {
    expect(isPlaywrightSupported('1.52.0')).toBe(false);
    expect(isPlaywrightSupported('1.66.0')).toBe(false);
    expect(isPlaywrightSupported('2.0.0')).toBe(false);
    expect(isPlaywrightSupported('not-a-version')).toBe(false);
  });
});

describe('readPackageVersion', () => {
  it('reads a real installed package version despite a restrictive "exports" map', async () => {
    // cloakbrowser's package.json only exports ".", "./puppeteer", "./human" —
    // no "./package.json" — so a naive require.resolve(`${pkg}/package.json`)
    // always throws ERR_PACKAGE_PATH_NOT_EXPORTED regardless of whether the
    // package is installed. This is the exact case that produced
    // `cloakbrowser: "unknown"` in `cloak version`.
    const version = await readPackageVersion('cloakbrowser');
    expect(version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('returns undefined for a package that is not installed', async () => {
    const version = await readPackageVersion('this-package-does-not-exist-cloak-test');
    expect(version).toBeUndefined();
  });

  it('reads a package with a normal (unrestricted) exports map', async () => {
    const version = await readPackageVersion('commander');
    expect(version).toMatch(/^\d+\.\d+\.\d+/);
  });
});
