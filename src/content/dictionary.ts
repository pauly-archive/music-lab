/**
 * 음악 용어 사전
 * body 는 인라인 문법([[...]], **...**)을 쓸 수 있다.
 * tool 은 이 용어를 직접 확인할 수 있는 도구 링크이다.
 */
export type TermCategory = 'basic' | 'interval' | 'scale' | 'chord' | 'harmony' | 'rhythm' | 'guitar';

export const TERM_CATEGORY_LABEL: Record<TermCategory, string> = {
  basic: '음악 기초',
  interval: '음정',
  scale: '음계와 조성',
  chord: '화음',
  harmony: '화성과 진행',
  rhythm: '리듬과 악보',
  guitar: '기타와 메탈',
};

export interface Term {
  id: string;
  ko: string;
  en: string;
  category: TermCategory;
  short: string;
  body?: string;
  /** 클래식과 재즈, 팝에서 부르는 이름이 다를 때 */
  usage?: string;
  tool?: { to: string; label: string };
  related?: string[];
  lessons?: string[];
}

export const TERMS: Term[] = [
  // 음악 기초
  { id: 'note-name', ko: '음이름', en: 'Note name', category: 'basic', short: '음의 절대적인 높이에 붙는 이름. C D E F G A B, 한국어로 다 라 마 바 사 가 나.', related: ['solfege', 'octave'], lessons: ['l1-note-names'], tool: { to: '/explore/piano', label: '피아노' } },
  { id: 'solfege', ko: '계이름', en: 'Solfege', category: 'basic', short: '도 레 미 파 솔 라 시. 고정도법과 이동도법에 따라 가리키는 음이 달라진다.', related: ['fixed-do', 'movable-do'], lessons: ['l1-note-names'] },
  { id: 'fixed-do', ko: '고정도법', en: 'Fixed do', category: 'basic', short: '조와 관계없이 도를 항상 C로 읽는 방법.', related: ['movable-do'], lessons: ['l1-note-names'] },
  { id: 'movable-do', ko: '이동도법', en: 'Movable do', category: 'basic', short: '조의 으뜸음을 도로 읽는 방법. 음의 역할(몇 번째 음인지)이 드러난다.', related: ['fixed-do', 'tonic'], lessons: ['l1-note-names'] },
  { id: 'pitch', ko: '음높이', en: 'Pitch', category: 'basic', short: '소리가 높고 낮게 느껴지는 정도. 주로 기본 주파수로 정해진다.', related: ['frequency'], lessons: ['l1-pitch-frequency'] },
  { id: 'frequency', ko: '주파수', en: 'Frequency', category: 'basic', short: '1초당 진동 횟수(Hz). A4 = 440Hz가 현대 표준 기준음이다.', related: ['octave', 'equal-temperament'], lessons: ['l1-pitch-frequency'], tool: { to: '/explore/piano', label: '피아노에서 주파수 보기' } },
  { id: 'octave', ko: '옥타브', en: 'Octave', category: 'basic', short: '주파수가 두 배인 두 음 사이의 거리. 같은 음이름이 반복된다. 완전8도.', related: ['frequency'], lessons: ['l1-pitch-frequency'] },
  { id: 'semitone', ko: '반음', en: 'Semitone, half step', category: 'basic', short: '12평균율에서 가장 작은 음 간격. 피아노의 바로 옆 건반.', related: ['whole-tone'], lessons: ['l1-semitone-whole'] },
  { id: 'whole-tone', ko: '온음', en: 'Whole tone, whole step', category: 'basic', short: '반음 두 개 거리.', related: ['semitone'], lessons: ['l1-semitone-whole'] },
  { id: 'equal-temperament', ko: '12평균율', en: '12-tone equal temperament', category: 'basic', short: '옥타브를 주파수 비가 같은 12개의 반음으로 나눈 조율. 반음의 비는 2의 12제곱근(약 1.0595).', body: '모든 조에서 같은 음정 크기를 쓸 수 있는 대신, 장3도처럼 순정 비율과 조금 차이 나는 음정이 생긴다. 완전5도는 순정 3:2보다 약 2센트 좁고, 장3도는 5:4보다 약 14센트 넓다.', related: ['frequency'], lessons: ['l1-pitch-frequency'] },
  { id: 'accidental', ko: '임시표', en: 'Accidental', category: 'basic', short: '음을 반음 단위로 올리거나 내리는 기호. ♯, ♭, ♮, 𝄪, 𝄫.', related: ['sharp', 'flat', 'natural'], lessons: ['l1-accidentals'] },
  { id: 'sharp', ko: '샵 (올림표)', en: 'Sharp', category: 'basic', short: '반음 올리는 기호 ♯.', related: ['flat', 'enharmonic'], lessons: ['l1-accidentals'] },
  { id: 'flat', ko: '플랫 (내림표)', en: 'Flat', category: 'basic', short: '반음 내리는 기호 ♭.', related: ['sharp', 'enharmonic'], lessons: ['l1-accidentals'] },
  { id: 'natural', ko: '제자리표', en: 'Natural', category: 'basic', short: '앞서 붙은 ♯이나 ♭, 조표의 효과를 취소하는 기호 ♮.', lessons: ['l1-accidentals'] },
  { id: 'enharmonic', ko: '이명동음', en: 'Enharmonic', category: 'basic', short: '높이는 같지만 이름이 다른 음. C♯과 D♭, B♯과 C 등.', body: '이름이 다르면 음악 안에서의 역할도 다르다. 코드와 음계의 철자는 도수에 맞춰 정한다.', related: ['sharp', 'flat'], lessons: ['l1-accidentals'] },

  // 음정
  { id: 'interval', ko: '음정', en: 'Interval', category: 'interval', short: '두 음 사이의 높이 차이. 도수(몇 도)와 성질(장, 단, 완전, 증, 감)로 부른다.', related: ['perfect-interval', 'major-interval'], lessons: ['l2-intervals'], tool: { to: '/explore/intervals', label: '음정 탐색기' } },
  { id: 'perfect-interval', ko: '완전음정', en: 'Perfect interval', category: 'interval', short: '1도, 4도, 5도, 8도의 기본 성질.', related: ['augmented', 'diminished'], lessons: ['l2-quality'] },
  { id: 'major-interval', ko: '장음정', en: 'Major interval', category: 'interval', short: '2도, 3도, 6도, 7도에서 넓은 쪽. 장3도는 반음 4개.', related: ['minor-interval'], lessons: ['l2-quality', 'l2-major-minor-third'] },
  { id: 'minor-interval', ko: '단음정', en: 'Minor interval', category: 'interval', short: '2도, 3도, 6도, 7도에서 장음정보다 반음 좁은 것. 단3도는 반음 3개.', body: '"단음정(短音程, minor)"은 홑음정(simple interval)을 뜻하는 "단음정(單音程)"과 한국어 발음이 같아 혼동하기 쉽다. 이 사이트는 홑음정을 "단음정(옥타브 이내)" 대신 "옥타브 이내 음정"으로 풀어 쓴다.', related: ['major-interval'], lessons: ['l2-quality'] },
  { id: 'augmented', ko: '증', en: 'Augmented', category: 'interval', short: '완전음정이나 장음정보다 반음 넓은 음정. 증3화음처럼 화음 이름에도 쓴다.', related: ['diminished', 'tritone'], lessons: ['l2-quality', 'l4-triad-types'] },
  { id: 'diminished', ko: '감', en: 'Diminished', category: 'interval', short: '완전음정이나 단음정보다 반음 좁은 음정. 감3화음, 감7화음처럼 화음 이름에도 쓴다.', related: ['augmented'], lessons: ['l2-quality', 'l4-triad-types'] },
  { id: 'tritone', ko: '트라이톤', en: 'Tritone', category: 'interval', short: '온음 3개(반음 6개) 거리. 증4도와 감5도를 함께 이르는 말.', body: '도미넌트 7화음의 3음과 7음 사이가 트라이톤이며, 해결하려는 성격의 핵심으로 설명된다. 메탈에서는 어두운 긴장감을 만드는 재료로 자주 쓰인다.', related: ['dominant', 'tritone-sub'], lessons: ['l2-quality', 'l8-functions'], tool: { to: '/explore/intervals?a=C4&b=F%234', label: 'C-F♯ 보기' } },
  { id: 'third', ko: '3도, 3음', en: 'Third', category: 'interval', short: '음정으로는 세 글자 거리, 화음에서는 근음 위 3도 음. 장단을 결정한다.', related: ['root', 'fifth'], lessons: ['l2-major-minor-third', 'l4-triads'] },
  { id: 'fifth', ko: '5도, 5음', en: 'Fifth', category: 'interval', short: '음정으로는 다섯 글자 거리, 화음에서는 근음 위 5도 음. 완전5도는 반음 7개.', related: ['power-chord', 'root'], lessons: ['l4-triads', 'mg-power-chord'] },
  { id: 'compound-interval', ko: '복음정', en: 'Compound interval', category: 'interval', short: '옥타브보다 넓은 음정. 9도 = 2도 + 옥타브.', related: ['extended-chord'], lessons: ['l2-compound'] },
  { id: 'inversion-interval', ko: '음정의 전위', en: 'Interval inversion', category: 'interval', short: '두 음의 위아래를 바꾸는 것. 도수 합은 9, 반음 합은 12, 장단과 증감은 바뀐다.', lessons: ['l2-compound'] },
  { id: 'consonance', ko: '협화음', en: 'Consonance', category: 'interval', short: '안정적으로 어울린다고 여겨지는 음정. 완전1, 5, 8도와 3도, 6도.', related: ['dissonance'], lessons: ['l2-consonance'] },
  { id: 'dissonance', ko: '불협화음', en: 'Dissonance', category: 'interval', short: '긴장감이 있다고 여겨지는 음정. 2도, 7도, 증감음정. 양식에 따라 쓰임이 다르다.', related: ['consonance'], lessons: ['l2-consonance'] },

  // 음계와 조성
  { id: 'scale', ko: '음계', en: 'Scale', category: 'scale', short: '음을 높이 순서로 늘어놓은 것. 간격 패턴이 음계의 성격을 정한다.', related: ['major-scale', 'mode'], tool: { to: '/explore/scales', label: '음계 탐색기' } },
  { id: 'major-scale', ko: '장음계', en: 'Major scale', category: 'scale', short: '온온반온온온반 간격의 7음 음계.', related: ['natural-minor', 'key-signature'], lessons: ['l3-major-scale'], tool: { to: '/explore/scales?root=C&type=major', label: 'C 장음계' } },
  { id: 'natural-minor', ko: '자연단음계', en: 'Natural minor', category: 'scale', short: '온반온온반온온 간격. 에올리안 선법과 같다.', related: ['harmonic-minor', 'melodic-minor', 'relative-key'], lessons: ['l3-minor-scales'] },
  { id: 'harmonic-minor', ko: '화성단음계', en: 'Harmonic minor', category: 'scale', short: '자연단음계의 7음을 반음 올려 이끎음을 만든 음계. 6음과 7음 사이가 증2도.', related: ['natural-minor', 'leading-tone'], lessons: ['l3-minor-scales'], tool: { to: '/explore/scales?root=A&type=harmonic-minor', label: 'A 화성단음계' } },
  { id: 'melodic-minor', ko: '가락단음계', en: 'Melodic minor', category: 'scale', short: '자연단음계의 6, 7음을 올린 음계. 클래식은 상행에서만, 재즈는 오르내림 모두 쓴다.', related: ['harmonic-minor'], lessons: ['l3-minor-scales'] },
  { id: 'mode', ko: '선법', en: 'Mode', category: 'scale', short: '같은 음 재료를 다른 중심음에서 시작한 음계. 도리안, 프리지안, 리디안 등.', related: ['scale', 'chord-scale'], lessons: ['l3-modes'] },
  { id: 'pentatonic', ko: '펜타토닉', en: 'Pentatonic scale', category: 'scale', short: '5음 음계. 메이저는 1 2 3 5 6, 마이너는 1 ♭3 4 5 ♭7.', related: ['blues-scale'], lessons: ['l3-pentatonic-blues'], tool: { to: '/metal/guitar', label: '지판에서 보기' } },
  { id: 'blues-scale', ko: '블루스 스케일', en: 'Blues scale', category: 'scale', short: '마이너 펜타토닉에 ♭5를 더한 6음 음계.', related: ['pentatonic'], lessons: ['l3-pentatonic-blues'] },
  { id: 'chromatic', ko: '반음계', en: 'Chromatic', category: 'scale', short: '12개 반음을 모두 쓰는 음계. 반음씩 움직이는 진행을 크로매틱하다고 한다.', tool: { to: '/explore/scales?root=C&type=chromatic', label: '반음계' } },
  { id: 'key', ko: '조', en: 'Key', category: 'scale', short: '중심음(으뜸음)과 음계 종류로 정해지는 음악의 중심. C장조, A단조 등.', related: ['tonic', 'key-signature'], tool: { to: '/explore/circle-of-fifths', label: '5도권' } },
  { id: 'key-signature', ko: '조표', en: 'Key signature', category: 'scale', short: '악보 맨 앞에 붙여 조 전체에 적용하는 ♯ 또는 ♭ 묶음.', related: ['circle-of-fifths'], lessons: ['l3-major-scale'] },
  { id: 'relative-key', ko: '나란한조', en: 'Relative key', category: 'scale', short: '조표가 같은 장조와 단조. C장조와 A단조. 관계조라고도 한다.', related: ['parallel-key'], lessons: ['l3-minor-scales'] },
  { id: 'parallel-key', ko: '같은으뜸음조', en: 'Parallel key', category: 'scale', short: '으뜸음이 같은 장조와 단조. C장조와 C단조. 동주조라고도 한다.', related: ['relative-key', 'borrowed-chord'], lessons: ['l9-borrowed'] },
  { id: 'circle-of-fifths', ko: '5도권', en: 'Circle of fifths', category: 'scale', short: '조를 완전5도 간격으로 원 위에 배열한 그림. 조표 개수와 가까운 조를 한눈에 보여 준다.', related: ['key-signature'], tool: { to: '/explore/circle-of-fifths', label: '5도권' } },
  { id: 'tonic', ko: '으뜸음, 토닉', en: 'Tonic', category: 'scale', short: '조의 중심음. 음계의 1음. 그 위의 화음은 으뜸화음(I).', related: ['dominant', 'subdominant'], lessons: ['l3-major-scale', 'l8-functions'] },
  { id: 'leading-tone', ko: '이끎음', en: 'Leading tone', category: 'scale', short: '으뜸음보다 반음 아래인 7음. 으뜸음으로 끌리는 성질이 강하다.', related: ['harmonic-minor'], lessons: ['l3-major-scale'] },

  // 화음
  { id: 'chord', ko: '화음, 코드', en: 'Chord', category: 'chord', short: '동시에 울리는 여러 음. 보통 3도씩 쌓은 구조로 이름을 붙인다.', related: ['triad', 'seventh-chord'], lessons: ['l4-triads'], tool: { to: '/explore/chords', label: '코드 탐색기' } },
  { id: 'triad', ko: '3화음', en: 'Triad', category: 'chord', short: '근음, 3음, 5음으로 된 화음. 메이저, 마이너, 증, 감 네 종류.', related: ['chord', 'root'], lessons: ['l4-triads', 'l4-triad-types'] },
  { id: 'root', ko: '근음', en: 'Root', category: 'chord', short: '화음을 3도로 쌓을 때 맨 아래가 되는 기준 음. 코드 이름의 첫 글자.', related: ['bass'], lessons: ['l4-triads'] },
  { id: 'bass', ko: '베이스', en: 'Bass', category: 'chord', short: '실제로 가장 낮게 울리는 음. 근음과 다를 수 있다.', related: ['root', 'slash-chord', 'inversion'], lessons: ['l4-triads', 'l4-inversions'] },
  { id: 'sus-chord', ko: 'sus 코드', en: 'Suspended chord', category: 'chord', short: '3음 대신 2도나 4도를 쓴 화음. 장단이 정해지지 않는다.', usage: '클래식의 계류음(suspension)은 해결되는 비화성음을 뜻해 쓰임이 조금 다르다.', lessons: ['l4-triad-types'], tool: { to: '/explore/chords?c=Csus4', label: 'Csus4' } },
  { id: 'inversion', ko: '자리바꿈', en: 'Inversion', category: 'chord', short: '근음이 아닌 구성음을 맨 아래에 둔 배치. 첫째, 둘째, 셋째 자리바꿈.', related: ['slash-chord', 'bass'], lessons: ['l4-inversions'], tool: { to: '/explore/chords?c=C&inv=1', label: '자리바꿈 보기' } },
  { id: 'slash-chord', ko: '슬래시 코드', en: 'Slash chord', category: 'chord', short: 'X/Y 형식. X 코드 위에, 베이스로 Y를 둔다.', related: ['inversion', 'bass'], lessons: ['l4-inversions'] },
  { id: 'seventh-chord', ko: '7화음', en: 'Seventh chord', category: 'chord', short: '3화음 위에 7도를 더한 화음. maj7, 7, m7, m7♭5, dim7 등.', usage: '클래식: 장7화음, 속7화음, 단7화음, 반감7화음, 감7화음.', lessons: ['l5-sevenths', 'l5-seventh-types'], tool: { to: '/explore/chords?c=Cmaj7', label: 'Cmaj7' } },
  { id: 'extended-chord', ko: '확장 화음', en: 'Extended chord', category: 'chord', short: '7화음 위에 9도, 11도, 13도를 계속 쌓은 화음.', related: ['tension', 'compound-interval'], lessons: ['l6-extensions'], tool: { to: '/explore/chords?c=Cmaj13', label: 'Cmaj13' } },
  { id: 'add-chord', ko: 'add 코드', en: 'Added-tone chord', category: 'chord', short: '7음 없이 특정 음만 더한 화음. Cadd9 = C E G D.', related: ['extended-chord'], lessons: ['l6-add-vs-extended'] },
  { id: 'tension', ko: '텐션', en: 'Tension', category: 'chord', short: '7화음 위에 더하는 9, 11, 13도와 그 변형. 코드 기능은 유지하며 색채를 더한다.', usage: '재즈와 팝 용어. 클래식에서는 같은 음을 비화성음이나 9화음으로 설명하기도 한다.', related: ['avoid-note', 'extended-chord'], lessons: ['l7-tensions'] },
  { id: 'avoid-note', ko: 'Avoid Note', en: 'Avoid note', category: 'chord', short: '코드가 지속될 때 길게 울리면 성격을 흐릴 수 있어 주의해서 쓰는 음. 절대 금지 규칙이 아니다.', related: ['tension', 'chord-scale'], lessons: ['l7-tensions'] },
  { id: 'voicing', ko: '보이싱', en: 'Voicing', category: 'chord', short: '화음 구성음을 실제로 배치하는 방법. 옥타브, 순서, 생략을 정한다.', related: ['inversion'], lessons: ['l6-voicing'], tool: { to: '/explore/chords?c=Cmaj7&v=drop2', label: '보이싱 바꾸기' } },
  { id: 'power-chord', ko: '파워코드', en: 'Power chord', category: 'chord', short: '근음과 완전5도(와 옥타브)로 된 화음. 3음이 없어 장단이 없다. 기호 E5.', related: ['fifth', 'palm-mute'], lessons: ['mg-power-chord'], tool: { to: '/explore/chords?c=E5', label: 'E5' } },
  { id: 'arpeggio', ko: '분산화음, 아르페지오', en: 'Arpeggio', category: 'chord', short: '화음의 구성음을 동시에가 아니라 차례로 연주하는 것.' },

  // 화성과 진행
  { id: 'diatonic', ko: '다이어토닉', en: 'Diatonic', category: 'harmony', short: '조의 음계 안에 있는 음만 쓰는 것. 다이어토닉 코드는 음계 각 음 위에 쌓은 코드.', related: ['roman-numeral'], lessons: ['l8-diatonic'] },
  { id: 'roman-numeral', ko: '로마 숫자 분석', en: 'Roman numeral analysis', category: 'harmony', short: '코드를 조 안의 위치(I, ii, V 등)로 표시하는 방법. 대문자는 메이저, 소문자는 마이너.', related: ['diatonic', 'harmonic-function'], lessons: ['l8-diatonic'], tool: { to: '/lab/progression', label: '진행 실험실' } },
  { id: 'harmonic-function', ko: '화성 기능', en: 'Harmonic function', category: 'harmony', short: '코드가 진행 안에서 하는 역할. 토닉(T), 서브도미넌트(SD), 도미넌트(D).', related: ['tonic', 'subdominant', 'dominant'], lessons: ['l8-functions'] },
  { id: 'dominant', ko: '딸림음, 도미넌트', en: 'Dominant', category: 'harmony', short: '음계의 5음, 또는 그 위의 화음(V). 도미넌트 7화음은 장3화음 + 단7도.', usage: '클래식: 딸림화음, 속7화음. 재즈와 팝: 도미넌트, 도미넌트 세븐스.', related: ['tritone', 'secondary-dominant'], lessons: ['l5-sevenths', 'l8-functions'] },
  { id: 'subdominant', ko: '버금딸림음, 서브도미넌트', en: 'Subdominant', category: 'harmony', short: '음계의 4음, 또는 그 위의 화음(IV). 기능으로는 IV와 ii를 묶는다.', related: ['harmonic-function'], lessons: ['l8-functions'] },
  { id: 'cadence', ko: '종지', en: 'Cadence', category: 'harmony', short: '구절의 끝을 만드는 화음 움직임. 정격(V-I), 변격(IV-I), 반종지(-V), 거짓종지(V-vi).', lessons: ['l9-progressions'] },
  { id: 'secondary-dominant', ko: '세컨더리 도미넌트', en: 'Secondary dominant', category: 'harmony', short: '으뜸화음이 아닌 다른 다이어토닉 코드로 향하는 도미넌트 7화음. V7/V 등.', usage: '클래식: 부속화음, 2차 딸림화음.', related: ['dominant'], lessons: ['l9-secondary-dominant'] },
  { id: 'borrowed-chord', ko: '차용화음', en: 'Borrowed chord, modal interchange', category: 'harmony', short: '같은 으뜸음의 다른 조나 선법에서 빌려온 코드. C장조의 Fm, A♭, B♭ 등.', usage: '클래식: 준고유화음.', related: ['parallel-key'], lessons: ['l9-borrowed'] },
  { id: 'tritone-sub', ko: '트라이톤 대리', en: 'Tritone substitution', category: 'harmony', short: '도미넌트 7화음을 근음이 트라이톤 떨어진 도미넌트 7화음으로 바꾸는 것. G7 → D♭7.', related: ['tritone', 'dominant'], lessons: ['l10-tritone-sub'] },
  { id: 'chord-scale', ko: '코드 스케일', en: 'Chord scale', category: 'harmony', short: '특정 코드 위에서 어울리는 음계. 텐션과 Avoid Note를 판단하는 기준으로 쓴다.', usage: '주로 재즈 교육(버클리 계열)에서 쓰는 개념.', related: ['mode', 'tension'], lessons: ['l7-tensions'] },
  { id: 'voice-leading', ko: '성부 진행', en: 'Voice leading', category: 'harmony', short: '화음이 바뀔 때 각 성부(음)가 어떻게 움직이는가. 가까운 음으로 부드럽게 잇는 것이 기본.' },
  { id: 'pedal-point', ko: '페달 포인트', en: 'Pedal point', category: 'harmony', short: '위의 화음이 바뀌는 동안 한 음(주로 베이스)을 계속 유지하는 기법. 메탈 리프에서 개방현을 반복하는 것도 이에 해당한다.', tool: { to: '/metal/riff-lab', label: '리프 실험실' } },

  // 리듬과 악보
  { id: 'beat', ko: '박', en: 'Beat', category: 'rhythm', short: '음악의 일정한 맥박. 발로 박자를 맞추는 단위.', related: ['bpm', 'time-signature'], lessons: ['l11-rhythm-basics'] },
  { id: 'bpm', ko: 'BPM', en: 'Beats per minute', category: 'rhythm', short: '1분당 박 수. 템포를 숫자로 나타낸다.', related: ['beat'], lessons: ['l11-rhythm-basics'], tool: { to: '/lab/metronome', label: '메트로놈' } },
  { id: 'time-signature', ko: '박자표', en: 'Time signature', category: 'rhythm', short: '한 마디의 박 수와 한 박의 음표 종류. 4/4, 3/4, 6/8 등.', related: ['beat'], lessons: ['l11-rhythm-basics'] },
  { id: 'tab', ko: '타브 악보', en: 'Tablature', category: 'rhythm', short: '기타 줄과 프렛 번호로 연주 위치를 적는 악보. 음 길이 정보는 보통 부족하다.', tool: { to: '/metal/riff-lab', label: '리프 실험실' } },

  // 기타와 메탈
  { id: 'tuning', ko: '튜닝', en: 'Tuning', category: 'guitar', short: '각 줄의 개방현 음높이를 정하는 것. 기타 표준 튜닝은 낮은 줄부터 E A D G B E.', related: ['drop-tuning'], tool: { to: '/metal/guitar', label: '기타 지판' } },
  { id: 'drop-tuning', ko: '드롭 튜닝', en: 'Drop tuning', category: 'guitar', short: '가장 낮은 줄만 온음 내린 튜닝. Drop D는 D A D G B E로, 한 손가락으로 파워코드를 잡을 수 있다.', related: ['tuning', 'power-chord'], tool: { to: '/metal/guitar', label: '튜닝 바꿔 보기' } },
  { id: 'palm-mute', ko: '팜 뮤트', en: 'Palm muting', category: 'guitar', short: '피킹하는 손 날을 브리지 근처 줄에 살짝 대어 소리를 짧고 단단하게 만드는 기법.', related: ['power-chord', 'riff'], tool: { to: '/metal/techniques/palm-muting', label: '연주 기법' } },
  { id: 'riff', ko: '리프', en: 'Riff', category: 'guitar', short: '곡의 뼈대가 되는 짧고 반복되는 악구. 록과 메탈에서 특히 중요하다.', related: ['power-chord', 'palm-mute'], tool: { to: '/metal/riff-lab', label: '리프 실험실' } },
];

export const TERM_MAP: Record<string, Term> = Object.fromEntries(TERMS.map((t) => [t.id, t]));
