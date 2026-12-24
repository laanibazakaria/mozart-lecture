import { analyserPlage } from './plage.js';

describe('analyserPlage', () => {
  const T = 1000;

  it('sans en-tête, ou illisible, sert le fichier entier', () => {
    for (const entete of [
      undefined,
      '',
      'bytes=',
      'bytes=-',
      'octets=0-1',
      'bytes=a-b',
      'bytes=0-1,5-9',
      'bytes=9-2',
    ]) {
      expect(analyserPlage(entete, T)).toEqual({ genre: 'entier' });
    }
  });

  it('lit « a-b » bornes incluses', () => {
    expect(analyserPlage('bytes=0-99', T)).toEqual({
      genre: 'partiel',
      debut: 0,
      fin: 99,
    });
  });

  it('lit « a- » jusqu’au dernier octet', () => {
    expect(analyserPlage('bytes=900-', T)).toEqual({
      genre: 'partiel',
      debut: 900,
      fin: 999,
    });
  });

  it('ramène une fin trop grande au dernier octet', () => {
    expect(analyserPlage('bytes=10-5000', T)).toMatchObject({
      debut: 10,
      fin: 999,
    });
  });

  it('lit « -n » comme les n derniers octets', () => {
    expect(analyserPlage('bytes=-100', T)).toMatchObject({
      debut: 900,
      fin: 999,
    });
    expect(analyserPlage('bytes=-5000', T)).toMatchObject({
      debut: 0,
      fin: 999,
    });
  });

  it('refuse un début au-delà du fichier, ou « -0 » : 416', () => {
    expect(analyserPlage('bytes=1000-', T)).toEqual({ genre: 'impossible' });
    expect(analyserPlage('bytes=5000-6000', T)).toEqual({
      genre: 'impossible',
    });
    expect(analyserPlage('bytes=-0', T)).toEqual({ genre: 'impossible' });
    expect(analyserPlage('bytes=0-', 0)).toEqual({ genre: 'impossible' });
  });
});
