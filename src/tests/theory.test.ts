import { describe, expect, it } from 'vitest';
import { Chord as TChord, Scale as TScale } from 'tonal';
import {
  analyzeInterval,
  availableVoicings,
  buildChord,
  buildScale,
  CHORD_TYPES,
  describeDiff,
  diatonicChords,
  enharmonicsOf,
  findChords,
  fmt,
  freqOf,
  getChordType,
  koreanKeyName,
  koreanNoteName,
  keySignatureOf,
  midiOf,
  parseChordSymbol,
  resolveFormula,
  scaleKeySignature,
  scaleSteps,
  solfegeOf,
  stackStructure,
  toggleTension,
  voiceChord,
} from '@/engine/theory';

const pcs = (root: string, id: string) => buildChord(root, getChordType(id)!).tones.map((t) => t.pc);

describe('기본 음 처리', () => {
  it('MIDI 와 주파수', () => {
    expect(midiOf('C4')).toBe(60);
    expect(midiOf('A4')).toBe(69);
    expect(freqOf('A4')).toBeCloseTo(440, 5);
    expect(freqOf('A5')).toBeCloseTo(880, 5);
    expect(freqOf('C4')).toBeCloseTo(261.626, 2);
  });

  it('옥타브 경계: B#3 = C4, Cb4 = B3', () => {
    expect(midiOf('B#3')).toBe(60);
    expect(midiOf('Cb4')).toBe(59);
  });

  it('계이름과 한국 음이름', () => {
    expect(solfegeOf('C')).toBe('도');
    expect(solfegeOf('F#')).toBe('파♯');
    expect(koreanNoteName('Bb')).toBe('내림나');
    expect(koreanKeyName('C', 'major')).toBe('다장조');
    expect(koreanKeyName('A', 'minor')).toBe('가단조');
  });

  it('이명동음', () => {
    expect(enharmonicsOf('C#')).toEqual(expect.arrayContaining(['C#', 'Db', 'B##']));
    expect(fmt('F##4')).toBe('F𝄪4');
    expect(fmt('Bb')).toBe('B♭');
    expect(fmt('Bbb')).toBe('B𝄫');
  });
});

describe('3화음 생성', () => {
  it('C Major = C, E, G', () => expect(pcs('C', 'maj')).toEqual(['C', 'E', 'G']));
  it('D Major = D, F#, A', () => expect(pcs('D', 'maj')).toEqual(['D', 'F#', 'A']));
  it('C Minor = C, Eb, G', () => expect(pcs('C', 'm')).toEqual(['C', 'Eb', 'G']));
  it('C 증3화음 = C, E, G#', () => expect(pcs('C', 'aug')).toEqual(['C', 'E', 'G#']));
  it('C 감3화음 = C, Eb, Gb', () => expect(pcs('C', 'dim')).toEqual(['C', 'Eb', 'Gb']));
  it('Gb Major = Gb, Bb, Db (플랫 표기 유지)', () => expect(pcs('Gb', 'maj')).toEqual(['Gb', 'Bb', 'Db']));
  it('F# Minor = F#, A, C#', () => expect(pcs('F#', 'm')).toEqual(['F#', 'A', 'C#']));
  it('E5 파워코드 = E, B', () => expect(pcs('E', '5')).toEqual(['E', 'B']));
});

describe('7화음과 확장 화음', () => {
  it('Cmaj7 = C, E, G, B', () => expect(pcs('C', 'maj7')).toEqual(['C', 'E', 'G', 'B']));
  it('C7 = C, E, G, Bb', () => expect(pcs('C', '7')).toEqual(['C', 'E', 'G', 'Bb']));
  it('Cm7 = C, Eb, G, Bb', () => expect(pcs('C', 'm7')).toEqual(['C', 'Eb', 'G', 'Bb']));
  it('Cdim7 = C, Eb, Gb, Bbb', () => expect(pcs('C', 'dim7')).toEqual(['C', 'Eb', 'Gb', 'Bbb']));
  it('Cm7b5 = C, Eb, Gb, Bb', () => expect(pcs('C', 'm7b5')).toEqual(['C', 'Eb', 'Gb', 'Bb']));
  it('Cmaj9 = C, E, G, B, D', () => expect(pcs('C', 'maj9')).toEqual(['C', 'E', 'G', 'B', 'D']));
  it('Cmaj11 = C, E, G, B, D, F', () => expect(pcs('C', 'maj11')).toEqual(['C', 'E', 'G', 'B', 'D', 'F']));
  it('Cmaj9(#11) = C, E, G, B, D, F#', () =>
    expect(pcs('C', 'maj9s11')).toEqual(['C', 'E', 'G', 'B', 'D', 'F#']));
  it('Cmaj13 = C, E, G, B, D, F, A', () =>
    expect(pcs('C', 'maj13')).toEqual(['C', 'E', 'G', 'B', 'D', 'F', 'A']));
  it('D#maj7(#5) 는 겹올림표 F## 를 쓴다', () => expect(pcs('D#', 'augmaj7')).toEqual(['D#', 'F##', 'A##', 'C##']));

  it('확장 화음은 9, 11, 13도를 옥타브 위에 둔다', () => {
    const c = buildChord('C', getChordType('maj13')!);
    expect(c.tones.map((t) => t.pitch)).toEqual(['C4', 'E4', 'G4', 'B4', 'D5', 'F5', 'A5']);
  });

  it('3도 쌓기 구조: Cmaj9(#11) 은 장3, 단3, 장3, 단3, 장3', () => {
    const steps = stackStructure(buildChord('C', getChordType('maj9s11')!));
    expect(steps.map((s) => s.nameKo)).toEqual(['장3도', '단3도', '장3도', '단3도', '장3도']);
  });

  it('카탈로그 공식은 Tonal.js 결과와 일치한다 (모든 근음)', () => {
    const map: Record<string, string> = {
      maj: 'M',
      m: 'm',
      aug: 'aug',
      dim: 'dim',
      maj7: 'maj7',
      '7': '7',
      m7: 'm7',
      m7b5: 'm7b5',
      dim7: 'dim7',
      maj9: 'maj9',
      '9': '9',
      m9: 'm9',
      '13': '13',
    };
    const roots = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    for (const [id, tsym] of Object.entries(map)) {
      for (const r of roots) {
        const ours = pcs(r, id);
        const theirs = TChord.get(`${r}${tsym}`).notes;
        if (id === '13') {
          // Tonal 의 13 화음은 11도를 생략한 형태
          expect(ours.filter((n) => theirs.includes(n)).length).toBe(theirs.length);
        } else expect(ours).toEqual(theirs);
      }
    }
  });

  it('모든 카탈로그 코드는 12개 근음에서 만들어진다', () => {
    for (const t of CHORD_TYPES)
      for (const r of ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])
        expect(buildChord(r, t).tones.length).toBe(t.formula.length);
  });
});

describe('텐션과 변형음', () => {
  it('maj7 + 9 = maj9', () => expect(resolveFormula(toggleTension(['1', '3', '5', '7'], '9')).id).toBe('maj9'));
  it('11 과 #11 은 함께 쓰지 않는다', () => {
    const f = toggleTension(['1', '3', '5', '7', '9', '11'], '#11');
    expect(f).toContain('#11');
    expect(f).not.toContain('11');
    expect(resolveFormula(f).id).toBe('maj9s11');
  });
  it('카탈로그에 없는 조합은 표기 규칙으로 이름을 만든다', () => {
    expect(resolveFormula(['1', '3', '5', 'b7', 'b9', '#11']).suffix).toBe('7(b9,#11)');
    expect(resolveFormula(['1', '3', '5', '9', '#11']).suffix).toBe('(add9,add#11)');
  });
  it('C7(b9) = C, E, G, Bb, Db', () => expect(pcs('C', '7b9')).toEqual(['C', 'E', 'G', 'Bb', 'Db']));
  it('C7(#9) = C, E, G, Bb, D#', () => expect(pcs('C', '7s9')).toEqual(['C', 'E', 'G', 'Bb', 'D#']));
});

describe('코드 심볼 해석', () => {
  const sym = (s: string) => {
    const p = parseChordSymbol(s)!;
    return { root: p.root, id: p.type.id, bass: p.bass };
  };
  it('기본 표기', () => {
    expect(sym('C')).toEqual({ root: 'C', id: 'maj', bass: undefined });
    expect(sym('Cmaj7').id).toBe('maj7');
    expect(sym('CM7').id).toBe('maj7');
    expect(sym('CΔ7').id).toBe('maj7');
    expect(sym('Cm7').id).toBe('m7');
    expect(sym('C-7').id).toBe('m7');
    expect(sym('F#m7b5')).toEqual({ root: 'F#', id: 'm7b5', bass: undefined });
    expect(sym('Bbø7').id).toBe('m7b5');
    expect(sym('Cmaj9(#11)').id).toBe('maj9s11');
    expect(sym('Cmaj9#11').id).toBe('maj9s11');
    expect(sym('C6/9').id).toBe('69');
    expect(sym('E5').id).toBe('5');
    expect(sym('C°7').id).toBe('dim7');
  });
  it('슬래시 코드', () => {
    expect(sym('C/E')).toEqual({ root: 'C', id: 'maj', bass: 'E' });
    expect(sym('Dm7/G')).toEqual({ root: 'D', id: 'm7', bass: 'G' });
    expect(sym('C6/9/E')).toEqual({ root: 'C', id: '69', bass: 'E' });
  });
  it('잘못된 입력', () => {
    expect(parseChordSymbol('H7')).toBeNull();
    expect(parseChordSymbol('')).toBeNull();
  });
});

describe('코드 역검색', () => {
  const top = (notes: string[], bass?: string) => findChords({ notes, bass })[0]?.symbol;
  it('C, E, G -> C', () => expect(top(['C', 'E', 'G'], 'C')).toBe('C'));
  it('C, E, G, B -> Cmaj7', () => expect(top(['C', 'E', 'G', 'B'], 'C')).toBe('Cmaj7'));
  it('C, E, G, Bb -> C7', () => expect(top(['C', 'E', 'G', 'Bb'], 'C')).toBe('C7'));
  it('C, E, G, B, D -> Cmaj9', () => expect(top(['C', 'E', 'G', 'B', 'D'], 'C')).toBe('Cmaj9'));
  it('C, E, G, B, D, F# -> Cmaj9(♯11)', () => expect(top(['C', 'E', 'G', 'B', 'D', 'F#'], 'C')).toBe('Cmaj9(♯11)'));
  it('E, B -> E5', () => expect(top(['E', 'B'], 'E')).toBe('E5'));
  it('A, C, E, G 는 Am7 과 C6 해석을 함께 보여 준다', () => {
    const r = findChords({ notes: ['A', 'C', 'E', 'G'], bass: 'A' }).map((c) => c.symbol);
    expect(r[0]).toBe('Am7');
    expect(r).toContain('C6/A');
  });
  it('베이스가 근음이 아니면 슬래시 코드로 표기', () => expect(top(['E', 'G', 'C'], 'E')).toBe('C/E'));
  it('5음 생략형도 찾는다', () => {
    const r = findChords({ notes: ['C', 'E', 'Bb'], bass: 'C' });
    expect(r[0].symbol).toBe('C7');
    expect(r[0].omitted).toEqual(['5']);
  });
  it('감7화음은 대칭이라 네 가지 이름이 가능하다', () => {
    const r = findChords({ notes: ['C', 'Eb', 'Gb', 'A'] }).filter((c) => c.chord.type.id === 'dim7');
    expect(r.length).toBe(4);
  });
});

describe('전위와 보이싱', () => {
  const c = buildChord('C', getChordType('maj')!);
  it('C 기본형, 1전위, 2전위', () => {
    expect(voiceChord(c, 'stack', { inversion: 0 }).notes.map((n) => n.pitch)).toEqual(['C4', 'E4', 'G4']);
    expect(voiceChord(c, 'stack', { inversion: 1 }).notes.map((n) => n.pitch)).toEqual(['E4', 'G4', 'C5']);
    expect(voiceChord(c, 'stack', { inversion: 2 }).notes.map((n) => n.pitch)).toEqual(['G4', 'C5', 'E5']);
  });
  it('Cmaj7 Drop 2', () => {
    const v = voiceChord(buildChord('C', getChordType('maj7')!), 'drop2', { inversion: 0 });
    expect(v.notes.map((n) => n.pitch)).toEqual(['G4', 'C5', 'E5', 'B5']);
  });
  it('Cmaj13 연주용 보이싱은 11음(F)과 5음을 생략한다', () => {
    const v = voiceChord(buildChord('C', getChordType('maj13')!), 'practical');
    const names = v.notes.map((n) => n.pitch.replace(/\d/, ''));
    expect(names).not.toContain('F');
    expect(v.omitted).toEqual(expect.arrayContaining(['11', '5']));
    expect(names[0]).toBe('C');
  });
  it('슬래시 베이스는 가장 아래에 놓인다', () => {
    const v = voiceChord(c, 'stack', { bass: 'D' });
    expect(v.notes[0].pitch.startsWith('D')).toBe(true);
    expect(v.notes[0].role).toBe('bass');
  });
  it('4음 화음에서만 Drop 2 를 제공한다', () => {
    expect(availableVoicings(c)).not.toContain('drop2');
    expect(availableVoicings(buildChord('C', getChordType('maj7')!))).toContain('drop2');
  });
});

describe('음정', () => {
  it('C-F# = 증4도, C-Gb = 감5도 (둘 다 6반음)', () => {
    const a = analyzeInterval('C4', 'F#4');
    const b = analyzeInterval('C4', 'Gb4');
    expect(a.nameKo).toBe('증4도');
    expect(b.nameKo).toBe('감5도');
    expect(a.semitones).toBe(6);
    expect(b.semitones).toBe(6);
  });
  it('장3도와 단3도', () => {
    expect(analyzeInterval('C4', 'E4').nameKo).toBe('장3도');
    expect(analyzeInterval('C4', 'Eb4').nameKo).toBe('단3도');
    expect(analyzeInterval('C4', 'D#4').nameKo).toBe('증2도');
  });
  it('복음정과 전위', () => {
    const n = analyzeInterval('C4', 'D5');
    expect(n.nameKo).toBe('장9도');
    expect(n.isCompound).toBe(true);
    expect(n.simple.nameKo).toBe('장2도');
    expect(analyzeInterval('C4', 'E4').inversion.nameKo).toBe('단6도');
    expect(analyzeInterval('C4', 'G4').inversion.nameKo).toBe('완전4도');
  });
  it('완전5도는 7반음, 협화 분류', () => {
    const p5 = analyzeInterval('E2', 'B2');
    expect(p5.semitones).toBe(7);
    expect(p5.consonance).toBe('perfect');
    expect(analyzeInterval('C4', 'D4').consonance).toBe('dissonant');
  });
});

describe('음계', () => {
  const notes = (r: string, id: string) => buildScale(r, id).notes.map((n) => n.pc);
  it('C Major Scale = C D E F G A B', () => expect(notes('C', 'major')).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']));
  it('A 자연단음계', () => expect(notes('A', 'natural-minor')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']));
  it('A 화성단음계', () => expect(notes('A', 'harmonic-minor')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G#']));
  it('E 프리지안', () => expect(notes('E', 'phrygian')).toEqual(['E', 'F', 'G', 'A', 'B', 'C', 'D']));
  it('E 프리지안 도미넌트', () => expect(notes('E', 'phrygian-dominant')).toEqual(['E', 'F', 'G#', 'A', 'B', 'C', 'D']));
  it('E 단조 펜타토닉', () => expect(notes('E', 'minor-pentatonic')).toEqual(['E', 'G', 'A', 'B', 'D']));
  it('F 리디안의 #4 = B', () => expect(notes('F', 'lydian')).toEqual(['F', 'G', 'A', 'B', 'C', 'D', 'E']));
  it('장음계 간격: 온 온 반 온 온 온 반', () => {
    expect(scaleSteps(buildScale('G', 'major')).map((s) => s.semitones)).toEqual([2, 2, 1, 2, 2, 2, 1]);
  });
  it('화성단음계의 증2도', () => {
    const s = scaleSteps(buildScale('A', 'harmonic-minor'));
    expect(s[5].semitones).toBe(3);
    expect(s[5].interval).toBe('2A');
  });
  it('Tonal.js 와 일치 (모든 근음의 장음계, 단음계)', () => {
    for (const r of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']) {
      expect(notes(r, 'major')).toEqual(TScale.get(`${r} major`).notes);
      expect(notes(r, 'natural-minor')).toEqual(TScale.get(`${r} minor`).notes);
      expect(notes(r, 'dorian')).toEqual(TScale.get(`${r} dorian`).notes);
    }
  });
});

describe('다이어토닉 화음과 조표', () => {
  it('C 장조 다이어토닉 3화음', () => {
    const d = diatonicChords(buildScale('C', 'major'), 3);
    expect(d.map((x) => x.chord.symbol)).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']);
    expect(d.map((x) => x.roman)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
  });
  it('C 장조 다이어토닉 7화음', () => {
    const d = diatonicChords(buildScale('C', 'major'), 4);
    expect(d.map((x) => x.chord.symbol)).toEqual(['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']);
  });
  it('A 화성단음계의 V7 = E7', () => {
    const d = diatonicChords(buildScale('A', 'harmonic-minor'), 4);
    expect(d[4].chord.symbol).toBe('E7');
    expect(d[0].chord.symbol).toBe('Am(maj7)');
  });
  it('조표', () => {
    expect(keySignatureOf('D', 'major').accidentals).toEqual(['F#', 'C#']);
    expect(keySignatureOf('Eb', 'major').alteration).toBe(-3);
    expect(keySignatureOf('E', 'minor').alteration).toBe(1);
    expect(scaleKeySignature(buildScale('D', 'dorian'))?.alteration).toBe(0);
  });
});

describe('코드 비교', () => {
  it('C7 -> Cmaj7 은 7음이 반음 올라간다', () => {
    const lines = describeDiff(buildChord('C', getChordType('7')!), buildChord('C', getChordType('maj7')!));
    expect(lines[0]).toContain('변경');
    expect(lines[0]).toContain('B');
  });
  it('Cmaj11 -> Cmaj9(#11) 은 F 가 F# 으로 바뀐다', () => {
    const lines = describeDiff(buildChord('C', getChordType('maj11')!), buildChord('C', getChordType('maj9s11')!));
    expect(lines.join(' ')).toContain('F♯');
  });
});
