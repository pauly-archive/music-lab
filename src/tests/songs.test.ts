import { describe, expect, it } from 'vitest';
import { analyzeChordInKey, nashvilleOf } from '@/engine/theory/progression';
import { parseChordSymbol } from '@/engine/theory/chords/parse';
import { ALL_TRACKS, bandEvents, TRACKS } from '@/engine/theory/ensemble';
import { beatsLabel, chordBeats, flattenBars, rng, songEvents, songQuestion, strumEvents, toMeasures, transposeBars, transposeKey } from '@/engine/theory/song';
import { FULL_BEATS, SECTION_BEATS } from '@/content/songs/beats';
import { FULL_SONGS as FULL } from '@/content/songs/full';
import { ALL_SONGS, ARTISTS, ARTIST_OF, SONG_MAP } from '@/content/songs';

describe('내슈빌 넘버', () => {
  it('으뜸음을 1로 두고 단화음에 - 를 붙인다', () => {
    expect(['C', 'G', 'Am', 'F'].map((c) => nashvilleOf(c, 'C'))).toEqual(['1', '5', '6-', '4']);
    expect(nashvilleOf('Am7', 'C')).toBe('6-7');
    expect(nashvilleOf('Bb', 'C')).toBe('♭7');
    expect(nashvilleOf('G/B', 'C')).toBe('5/7');
    expect(nashvilleOf('Bbm', 'F')).toBe('4-');
  });
  it('조를 옮겨도 숫자는 같다', () => {
    const inC = ['C', 'F', 'G', 'Am'].map((c) => nashvilleOf(c, 'C'));
    const inE = ['E', 'A', 'B', 'C#m'].map((c) => nashvilleOf(c, 'E'));
    expect(inE).toEqual(inC);
  });
});

describe('합주 편곡 엔진', () => {
  const symbols = ['C', 'G', 'Am', 'F'];
  it('트랙을 끄면 그 악기 이벤트가 없다', () => {
    const all = bandEvents(symbols, 120, ALL_TRACKS).events;
    for (const inst of ['kick', 'snare', 'hat', 'bass', 'guitar', 'piano']) expect(all.some((e) => e.instrument === inst), inst).toBe(true);
    const noBass = bandEvents(symbols, 120, { ...ALL_TRACKS, bass: false }).events;
    expect(noBass.some((e) => e.instrument === 'bass')).toBe(false);
    const none = bandEvents(symbols, 120, { drums: false, bass: false, rhythm: false, keys: false, lead: false }).events;
    expect(none.every((e) => e.midis.length === 0)).toBe(true);
    expect(none).toHaveLength(4);
  });
  it('한 코드가 한 마디이고 index 는 마디 번호', () => {
    const { events, length } = bandEvents(symbols, 120, ALL_TRACKS);
    expect(length).toBeCloseTo(8, 5); // 120 BPM 4/4 네 마디 = 8초
    const bassFirst = events.filter((e) => e.instrument === 'bass' && e.index === 0);
    expect(bassFirst[0].midis[0] % 12).toBe(0); // C
    const bar2 = events.filter((e) => e.instrument === 'bass' && e.index === 1);
    expect(bar2[0].midis[0] % 12).toBe(7); // G
    expect(Math.max(...events.map((e) => e.index ?? 0))).toBe(3);
  });
  it('트랙 정보가 모두 있다', () => {
    expect(TRACKS.map((t) => t.id).sort()).toEqual(Object.keys(ALL_TRACKS).sort());
  });
});

describe('곡 분석 엔진', () => {
  it('코드 하나를 한 마디로 재생하고, 반 마디로 바꿀 수 있다', () => {
    const slots = flattenBars([['F'], ['Bb', 'Bbm'], ['F', 'Am', 'A']]);
    expect(slots.map((s) => s.beats)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(chordBeats('4/4', 'half')).toBe(2);
    expect(chordBeats('6/8', 'bar')).toBe(2);
    const { length, events } = songEvents(slots, 'F', 'major', 60);
    expect(length).toBeCloseTo(24, 5);
    expect(events.filter((e) => e.index !== undefined)).toHaveLength(6);
  });
  it('조 옮기기', () => {
    expect(transposeBars([['F', 'Am'], ['Bbm']], 'F', 'G')).toEqual([['G', 'Bm'], ['Cm']]);
    expect(transposeKey('F#', 'F', 'G')).toBe('G#');
  });
  it('같은 seed 는 같은 문제를 만든다', () => {
    const song = ALL_SONGS[0];
    expect(songQuestion(song, 42)).toEqual(songQuestion(song, 42));
    expect(rng(1)()).toBe(rng(1)());
  });
  it('문제의 정답이 보기 안에 있고 보기는 중복이 없다', () => {
    for (const song of ALL_SONGS)
      for (let seed = 1; seed < 80; seed++) {
        const q = songQuestion(song, seed);
        expect(q.answer, `${song.id} ${seed}`).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.choices.length);
        expect(new Set(q.choices).size).toBe(q.choices.length);
        if (q.kind === 'blank') expect(q.section).toBeDefined();
      }
    // 곡이 많아져 CI 에서 5초를 넘길 때가 있다
  }, 30000);
});

describe('곡 데이터', () => {
  it('모든 코드를 해석할 수 있고 조 안에서 분석된다', () => {
    for (const song of ALL_SONGS)
      for (const sec of song.sections)
        for (const bar of sec.bars)
          for (const c of bar) {
            expect(parseChordSymbol(c), `${song.id} ${c}`).not.toBeNull();
            expect(analyzeChordInKey(c, sec.key ?? song.key, song.mode), `${song.id} ${c}`).not.toBeNull();
          }
  });
  it('출처와 설명이 있다', () => {
    for (const song of ALL_SONGS) {
      expect(song.sources.length).toBeGreaterThanOrEqual(2);
      for (const s of song.sources) expect(s.url.startsWith('https://')).toBe(true);
      expect(song.points.length).toBeGreaterThan(0);
      expect(SONG_MAP[song.id]).toBe(song);
    }
  });
  it('포인트에 나온 코드는 곡 안에 있다', () => {
    for (const song of ALL_SONGS) {
      const all = new Set(song.sections.flatMap((s) => s.bars.flat()));
      for (const p of song.points) for (const c of p.chords ?? []) expect(all.has(c), `${song.id} ${c}`).toBe(true);
    }
  });
  it('핵심 분석이 데이터와 맞는다', () => {
    expect(analyzeChordInKey('Bbm', 'F', 'major')?.roman).toBe('iv');
    expect(analyzeChordInKey('B', 'G', 'major')?.roman).toBe('V/vi');
    expect(analyzeChordInKey('F#', 'A', 'major')?.roman).toBe('V/ii');
    expect(analyzeChordInKey('Dm7', 'A', 'major')?.roman).toBe('iv7');
  });
});

describe('가수 목록', () => {
  it('가수와 곡 id가 겹치지 않는다', () => {
    expect(new Set(ARTISTS.map((a) => a.id)).size).toBe(ARTISTS.length);
    expect(new Set(ALL_SONGS.map((s) => s.id)).size).toBe(ALL_SONGS.length);
  });
  it('가수마다 곡과 출처가 있고 곡의 가수 이름이 맞는다', () => {
    for (const a of ARTISTS) {
      expect(a.songs.length, a.id).toBeGreaterThan(0);
      expect(a.sources.length, a.id).toBeGreaterThan(0);
      for (const s of a.songs) {
        expect(s.artist, s.id).toBe(a.name);
        expect(ARTIST_OF[s.id]).toBe(a);
      }
    }
  });
  it('모든 곡이 채보 출처를 밝힌다', () => {
    for (const s of ALL_SONGS) expect(s.sources.some((x) => /채보/.test(x.label)), s.id).toBe(true);
  });
});

describe('반주 박자', () => {
  const bars = [['F'], ['Bb', 'C'], ['F', 'Am', 'Bb', 'Bbm']];
  it('통기타 스트로크는 코드가 많은 마디에서도 8분음표보다 촘촘해지지 않는다', () => {
    const { events, length } = strumEvents(flattenBars(bars), 'F', 'major', 120);
    const eighth = 0.25;
    const times = events.filter((e) => e.midis.length).map((e) => e.time);
    for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(eighth - 1e-9);
    for (const t of times) expect(Math.abs(t / eighth - Math.round(t / eighth))).toBeLessThan(1e-9);
    expect(length).toBeCloseTo(7 * 4 * 0.5);
  });
  it('6/8박자는 점4분음표 한 박을 8분음표 세 칸으로 나누어 친다', () => {
    const bpm = 60;
    const { events, length } = strumEvents(flattenBars([['F']]), 'F', 'major', bpm, true, '6/8');
    const third = 1 / 3;
    const hits = events.filter((e) => e.midis.length).map((e) => e.time);
    for (const t of hits) expect(Math.abs(t / third - Math.round(t / third))).toBeLessThan(1e-9);
    expect(hits).toHaveLength(12);
    const accents = events.filter((e) => e.instrument === 'click-accent').map((e) => e.time);
    expect(accents).toEqual([0, 2]);
    expect(length).toBeCloseTo(4);
  });
  it('템포를 여러 자료로 확인한 곡은 그 값을 쓴다', () => {
    const byId = (id: string) => ALL_SONGS.find((x) => x.id === id)!;
    expect(byId('congratulations').bpm).toBe(90);
    expect(byId('seasons').bpm).toBe(61);
    expect(byId('for-lovers-who-hesitate').meter).toBe('6/8');
  });
  it('피아노 반주는 한 박에 한 번 화음을 치고 왼손 베이스를 낮게 둔다', () => {
    const { events } = songEvents(flattenBars([['F']]), 'F', 'major', 120);
    const lh = events.find((e) => e.index === 0)!;
    expect(lh.midis[0]).toBeLessThan(48);
    expect(events.filter((e) => e.index === undefined && e.midis.length)).toHaveLength(4);
    expect(events.every((e) => !e.midis.length || e.instrument === 'piano')).toBe(true);
  });
});

describe('구간 이름', () => {
  const ALLOWED = /^(전주|1절|2절|후렴 직전|후렴|후렴 앞부분|후렴 끝|마지막 후렴|브리지|간주|후주|1절과 후렴|2절 후렴 직전|앞부분|중간 부분|뒷부분|끝)$/;
  it('누구나 아는 말로 적고 한 곡 안에서 겹치지 않는다', () => {
    for (const song of ALL_SONGS) {
      const names = song.sections.map((s) => s.name);
      expect(new Set(names).size, song.id).toBe(names.length);
      for (const n of names) expect(n, `${song.id} ${n}`).toMatch(ALLOWED);
    }
  });
});

describe('가사 첫머리', () => {
  it('구간 위치를 찾는 데 필요한 세 단어 이내만 적는다', () => {
    let count = 0;
    for (const song of ALL_SONGS)
      for (const sec of song.sections)
        if (sec.cue) {
          count++;
          expect(sec.cue.trim().split(/\s+/).length, `${song.id} ${sec.name}`).toBeLessThanOrEqual(3);
        }
    expect(count).toBeGreaterThan(0);
  });
});

describe('코드 아래 낱말', () => {
  it('코드 수와 같고 낱말 하나를 세 글자 이내로 줄인다', () => {
    let count = 0;
    for (const song of ALL_SONGS)
      for (const sec of song.sections)
        if (sec.words) {
          count++;
          expect(sec.words.length, `${song.id} ${sec.name}`).toBe(sec.bars.flat().length);
          for (const w of sec.words) if (w !== null) expect(w, `${song.id} ${sec.name}`).toMatch(/^\S{1,3}~?$/u);
        }
    expect(count).toBeGreaterThan(0);
  });
});

describe('곡 설명 문장', () => {
  it('마침표로 끝나는 문장은 명사로 끝나지 않는다', () => {
    const bad: string[] = [];
    for (const song of ALL_SONGS) {
      const texts = [song.keyNote, song.bpmNote, song.dataNote, song.capo ?? '', ...song.sections.map((s) => s.note ?? ''), ...song.points.map((p) => p.text)];
      for (const t of texts)
        for (const m of t.matchAll(/(\S+)\.(?=\s|$)/g)) if (!/(다|요|니다)$/.test(m[1])) bad.push(`${song.id}: ${m[1]}.`);
    }
    for (const a of ARTISTS) for (const m of a.summary.matchAll(/(\S+)\.(?=\s|$)/g)) if (!/(다|요|니다)$/.test(m[1])) bad.push(`${a.id}: ${m[1]}.`);
    expect(bad).toEqual([]);
  });
});

describe('전곡 모드', () => {
  it('모든 곡에 채보 순서를 따른 전곡 데이터가 있고 코드는 모두 읽힌다', async () => {
    const { FULL_SONGS } = await import('@/content/songs/full');
    const { parseChordSymbol } = await import('@/engine/theory/chords/parse');
    const NAMES = /^(전주|\d절|후렴 직전|후렴|브리지|간주|기타 솔로|후주|처음부터 끝까지)$/;
    for (const s of ALL_SONGS) {
      const full = FULL_SONGS[s.id];
      expect(full, s.id).toBeDefined();
      for (const p of full.parts) {
        expect(p.name, s.id).toMatch(NAMES);
        for (const bar of p.bars) for (const c of bar) expect(parseChordSymbol(c), `${s.id} ${c}`).not.toBeNull();
      }
    }
    expect(Object.keys(FULL_SONGS).sort()).toEqual(ALL_SONGS.map((s) => s.id).sort());
  });
});

describe('코드 길이', () => {
  const count = (bars: string[][]) => bars.reduce((n, b) => n + b.length, 0);
  it('구간마다 코드 수와 길이 수가 같고 마디가 딱 떨어진다', () => {
    for (const [id, secs] of Object.entries(SECTION_BEATS)) {
      const song = SONG_MAP[id];
      expect(song, id).toBeDefined();
      expect(secs.length, id).toBe(song.sections.length);
      const bar = chordBeats(song.meter);
      song.sections.forEach((sec, i) => {
        expect(secs[i].length, `${id} ${sec.name}`).toBe(count(sec.bars));
        expect(sec.beats, `${id} ${sec.name}`).toEqual(secs[i]);
        expect(secs[i].every((b) => Number.isInteger(b) && b > 0), `${id} ${sec.name}`).toBe(true);
        expect(secs[i].reduce((a, b) => a + b, 0) % bar, `${id} ${sec.name}`).toBe(0);
      });
    }
  });

  it('전곡 모드 파트마다 코드 수와 길이 수가 같다', () => {
    for (const [id, parts] of Object.entries(FULL_BEATS)) {
      const full = FULL[id];
      expect(parts.length, id).toBe(full.parts.length);
      full.parts.forEach((p, i) => {
        expect(parts[i].length, `${id} ${p.name}`).toBe(count(p.bars));
        expect(parts[i].every((b) => Number.isInteger(b) && b > 0), `${id} ${p.name}`).toBe(true);
        expect(parts[i].reduce((x, y) => x + y, 0) % chordBeats(SONG_MAP[id].meter), `${id} ${p.name} 마디`).toBe(0);
      });
    }
  });

  it('0+0 앞부분은 코드 하나가 한 마디 이상이고 한 마디에 코드 넷이 몰리지 않는다', () => {
    const sec = SONG_MAP['zero-plus-zero'].sections[0];
    const slots = flattenBars(sec.bars, 4, sec.beats);
    expect(slots.map((s) => s.beats)).toEqual([4, 4, 4, 4, 8, 8]);
    const measures = toMeasures(slots, 4);
    expect(measures).toHaveLength(8);
    expect(measures.every((m) => m.length === 1)).toBe(true);
    // 앞 네 코드는 한 마디씩, Bm7과 E는 두 마디씩 이어진다
    expect(measures[0][0]).toMatchObject({ symbol: 'A', tie: false });
    expect(measures[5][0]).toMatchObject({ symbol: 'Bm7', tie: true });
  });

  it('마디를 넘는 코드는 다음 마디로 나누고 반 마디 코드는 한 마디에 둘이 들어간다', () => {
    const measures = toMeasures(
      [
        { symbol: 'C', bar: 0, beats: 6 },
        { symbol: 'G', bar: 0, beats: 2 },
      ],
      4,
    );
    expect(measures.map((m) => m.map((c) => `${c.symbol}${c.beats}${c.tie ? '~' : ''}`))).toEqual([['C4'], ['C2~', 'G2']]);
    expect(beatsLabel(8, 4)).toBe('2마디');
    expect(beatsLabel(2, 4)).toBe('반 마디');
    expect(beatsLabel(6, 4)).toBe('1마디 반');
    expect(beatsLabel(1, 4)).toBe('1박');
  });

  it('재생 길이는 코드 길이의 합과 같다', () => {
    const song = SONG_MAP['landing-in-love'];
    const sec = song.sections[0];
    const { length } = songEvents(flattenBars(sec.bars, 4, sec.beats), song.key, song.mode, 120);
    expect(length).toBeCloseTo((sec.beats!.reduce((a, b) => a + b, 0) * 60) / 120, 5);
  });
});

describe('한로로 전곡', () => {
  it('본인이 부른 공식 발매곡을 모두 두고 제외한 곡은 넣지 않는다', () => {
    const a = ARTISTS.find((x) => x.id === 'hanroro')!;
    const titles = [...a.songs.map((s) => s.title), ...(a.uncharted ?? []).map((u) => u.title)];
    expect(titles.length).toBe(32);
    expect(new Set(titles).size).toBe(titles.length);
    for (const t of ['잔혹한 천사의 테제', '안녕', 'Like My Groove', 'Do What You Like', 'Cutie Pie', 'So Nice']) expect(titles).not.toContain(t);
    expect(a.featured).toEqual(['landing-in-love', 'ipchun']);
    for (const id of a.featured ?? []) expect(SONG_MAP[id]?.artist).toBe('한로로');
  });
});

describe('사용자 채보 출처 안내', () => {
  it('사용자 채보를 출처로 쓴 곡은 모두 화면 안내가 나온다', async () => {
    const { userChartNotice, userChartSources } = await import('@/content/songs');
    const missing = ALL_SONGS.filter((s) => userChartSources(s).length && !userChartNotice(s)).map((s) => s.id);
    expect(missing).toEqual([]);
    expect(userChartNotice(SONG_MAP['bol4-galaxy'])).toContain('Chords Easy');
    expect(userChartNotice(SONG_MAP['ipchun'])).toContain('Ultimate Guitar');
  });
});
