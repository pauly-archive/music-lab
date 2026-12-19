import { describe, expect, it } from 'vitest';
import { fitsChord, guitarFrets, guitarVoicing, OPEN_SHAPES, STANDARD_STRINGS } from '@/engine/theory/guitarVoicing';
import { capoShape, strumEvents, songEvents } from '@/engine/theory/song';
import { ALL_SONGS } from '@/content/songs';
import { FULL_SONGS } from '@/content/songs/full';

describe('통기타 코드 모양', () => {
  it('개방현 코드표의 모양은 모두 그 코드의 구성음만 쓰고 맨 아래 음이 베이스다', () => {
    for (const [name, frets] of Object.entries(OPEN_SHAPES)) expect(fitsChord(frets, name), name).toBe(true);
  });

  it('기본 코드는 교본의 개방현 모양으로 잡는다', () => {
    expect(guitarFrets('G')).toEqual([3, 2, 0, 0, 0, 3]);
    expect(guitarFrets('C')).toEqual([null, 3, 2, 0, 1, 0]);
    expect(guitarVoicing('E')).toEqual([40, 47, 52, 56, 59, 64]);
  });

  it('개방현 모양이 없는 코드는 바레 모양처럼 손가락 네 개로 잡을 수 있는 모양을 찾는다', () => {
    expect(guitarFrets('F')).toEqual([1, 3, 3, 2, 1, 1]);
    expect(guitarFrets('Bm')).toEqual([null, 2, 4, 4, 3, 2]);
  });

  it('카포를 끼우면 카포 기준 모양으로 잡고 소리는 카포만큼 올라간다', () => {
    // 카포 2에서 F#은 E 모양이다
    expect(capoShape('F#', 2)).toBe('E');
    expect(guitarVoicing('E', 2)).toEqual([42, 49, 54, 58, 61, 66]);
  });

  it('수록 곡의 모든 코드에 기타 모양이 있고 구성음만 울린다', () => {
    const chords = new Set<string>();
    for (const song of ALL_SONGS) for (const sec of song.sections) sec.bars.flat().forEach((c) => chords.add(c));
    for (const full of Object.values(FULL_SONGS)) for (const p of full.parts) p.bars.flat().forEach((c) => chords.add(c));
    for (const c of chords) {
      for (const capo of [0, 1, 2, 3, 5]) {
        const name = capoShape(c, capo);
        const frets = guitarFrets(name);
        expect(frets, `${c} 카포 ${capo}`).not.toBeNull();
        expect(fitsChord(frets!, name, STANDARD_STRINGS), `${c} 카포 ${capo}`).toBe(true);
      }
    }
  });

  it('같은 코드라도 통기타와 피아노는 다른 음으로 울린다', () => {
    const slots = [{ symbol: 'G', bar: 0, beats: 4 }];
    const guitar = strumEvents(slots, 'G', 'major', 90).events[0].midis;
    const piano = songEvents(slots, 'G', 'major', 90).events.filter((e) => e.midis.length > 2)[0].midis;
    expect(guitar).toEqual([43, 47, 50, 55, 59, 67]);
    expect(guitar).not.toEqual(piano);
  });
});

describe('바레 코드 모양', () => {
  it('바레 모양표는 근음을 어느 프렛에 두어도 그 코드의 구성음만 낸다', async () => {
    const { BARRE_FORMS } = await import('@/engine/theory/guitarVoicing');
    const names: Record<string, string> = { maj: '', m: 'm', '7': '7', m7: 'm7', maj7: 'maj7', sus4: 'sus4', sus2: 'sus2', '7sus4': '7sus4', m7b5: 'm7b5', dim: 'dim', dim7: 'dim7' };
    for (const form of BARRE_FORMS) {
      const fret = 3;
      const frets = form.offsets.map((o) => (o === null ? null : fret + o));
      const root = form.string === 0 ? 'G' : 'C';
      expect(fitsChord(frets, root + names[form.type]), `${form.string} ${form.type}`).toBe(true);
    }
  });
});
