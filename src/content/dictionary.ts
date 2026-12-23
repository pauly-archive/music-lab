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
  { id: 'note-name', ko: '음이름', en: 'Note name', category: 'basic', short: '음의 절대적인 높이에 붙이는 이름입니다. 영어로는 C D E F G A B라고 하고, 한국어로는 다 라 마 바 사 가 나라고 합니다.', related: ['solfege', 'octave'], lessons: ['l1-note-names'], tool: { to: '/explore/piano', label: '피아노' } },
  { id: 'solfege', ko: '계이름', en: 'Solfege', category: 'basic', short: '도 레 미 파 솔 라 시로 음을 부르는 이름입니다. 고정도법과 이동도법 중 어느 쪽을 쓰느냐에 따라 같은 계이름이 가리키는 음이 달라집니다.', related: ['fixed-do', 'movable-do'], lessons: ['l1-note-names'] },
  { id: 'fixed-do', ko: '고정도법', en: 'Fixed do', category: 'basic', short: '조와 관계없이 도를 항상 C로 읽는 방법입니다.', related: ['movable-do'], lessons: ['l1-note-names'] },
  { id: 'movable-do', ko: '이동도법', en: 'Movable do', category: 'basic', short: '조의 으뜸음을 도로 읽는 방법입니다. 이렇게 읽으면 각 음이 그 조에서 몇 번째 음인지가 이름에 드러납니다.', related: ['fixed-do', 'tonic'], lessons: ['l1-note-names'] },
  { id: 'pitch', ko: '음높이', en: 'Pitch', category: 'basic', short: '소리가 높거나 낮게 느껴지는 정도를 말합니다. 대부분 소리의 기본 주파수로 정해집니다.', related: ['frequency'], lessons: ['l1-pitch-frequency'] },
  { id: 'frequency', ko: '주파수', en: 'Frequency', category: 'basic', short: '소리가 1초 동안 진동하는 횟수이며 단위는 Hz입니다. 현대 표준 기준음은 A4를 440Hz로 맞춥니다.', related: ['octave', 'equal-temperament'], lessons: ['l1-pitch-frequency'], tool: { to: '/explore/piano', label: '피아노에서 주파수 보기' } },
  { id: 'octave', ko: '옥타브', en: 'Octave', category: 'basic', short: '주파수가 정확히 두 배 차이 나는 두 음 사이의 거리입니다. 한 옥타브를 올라가면 같은 음이름이 다시 나오며, 음정 이름으로는 완전8도라고 합니다.', related: ['frequency'], lessons: ['l1-pitch-frequency'] },
  { id: 'semitone', ko: '반음', en: 'Semitone, half step', category: 'basic', short: '12평균율에서 가장 작은 음 간격입니다. 피아노에서는 검은건반을 포함해 바로 옆 건반까지의 거리가 반음입니다.', related: ['whole-tone'], lessons: ['l1-semitone-whole'] },
  { id: 'whole-tone', ko: '온음', en: 'Whole tone, whole step', category: 'basic', short: '반음 두 개를 합친 거리입니다.', related: ['semitone'], lessons: ['l1-semitone-whole'] },
  { id: 'equal-temperament', ko: '12평균율', en: '12-tone equal temperament', category: 'basic', short: '옥타브를 주파수 비가 모두 같은 12개의 반음으로 나누는 조율 방법입니다. 이때 반음 하나의 주파수 비는 2의 12제곱근, 약 1.0595입니다.', body: '모든 조에서 같은 음정 크기를 쓸 수 있는 대신, 장3도처럼 순정 비율과 조금 차이 나는 음정이 생깁니다. 완전5도는 순정 3:2보다 약 2센트 좁고, 장3도는 5:4보다 약 14센트 넓습니다.', related: ['frequency'], lessons: ['l1-pitch-frequency'] },
  { id: 'accidental', ko: '임시표', en: 'Accidental', category: 'basic', short: '음을 반음 단위로 올리거나 내리는 기호입니다. ♯, ♭, ♮과 겹올림표 𝄪, 겹내림표 𝄫이 있습니다.', related: ['sharp', 'flat', 'natural'], lessons: ['l1-accidentals'] },
  { id: 'sharp', ko: '샵 (올림표)', en: 'Sharp', category: 'basic', short: '음을 반음 올리는 기호로, ♯로 적습니다.', related: ['flat', 'enharmonic'], lessons: ['l1-accidentals'] },
  { id: 'flat', ko: '플랫 (내림표)', en: 'Flat', category: 'basic', short: '음을 반음 내리는 기호로, ♭로 적습니다.', related: ['sharp', 'enharmonic'], lessons: ['l1-accidentals'] },
  { id: 'natural', ko: '제자리표', en: 'Natural', category: 'basic', short: '앞에서 붙은 ♯이나 ♭, 또는 조표의 효과를 취소하는 기호로, ♮로 적습니다.', lessons: ['l1-accidentals'] },
  { id: 'enharmonic', ko: '이명동음', en: 'Enharmonic', category: 'basic', short: '높이는 같지만 이름이 다른 음을 말합니다. C♯과 D♭, B♯과 C가 그 예입니다.', body: '이름이 다르면 음악 안에서의 역할도 다릅니다. 코드와 음계의 철자는 도수에 맞춰 정합니다.', related: ['sharp', 'flat'], lessons: ['l1-accidentals'] },

  // 음정
  { id: 'interval', ko: '음정', en: 'Interval', category: 'interval', short: '두 음 사이의 높이 차이를 말합니다. 몇 도인지를 나타내는 도수와 장, 단, 완전, 증, 감 같은 성질을 함께 붙여 부릅니다.', related: ['perfect-interval', 'major-interval'], lessons: ['l2-intervals'], tool: { to: '/explore/intervals', label: '음정 탐색기' } },
  { id: 'perfect-interval', ko: '완전음정', en: 'Perfect interval', category: 'interval', short: '1도, 4도, 5도, 8도가 기본으로 갖는 성질입니다. 이 음정들에는 장과 단의 구분이 없습니다.', related: ['augmented', 'diminished'], lessons: ['l2-quality'] },
  { id: 'major-interval', ko: '장음정', en: 'Major interval', category: 'interval', short: '2도, 3도, 6도, 7도 가운데 넓은 쪽을 장음정이라고 합니다. 예를 들어 장3도는 반음 4개 거리입니다.', related: ['minor-interval'], lessons: ['l2-quality', 'l2-major-minor-third'] },
  { id: 'minor-interval', ko: '단음정', en: 'Minor interval', category: 'interval', short: '2도, 3도, 6도, 7도에서 장음정보다 반음 좁은 음정입니다. 예를 들어 단3도는 반음 3개 거리입니다.', body: '"단음정(短音程, minor)"은 홑음정(simple interval)을 뜻하는 "단음정(單音程)"과 한국어 발음이 같아 혼동하기 쉽습니다. 이 사이트는 홑음정을 "단음정(옥타브 이내)" 대신 "옥타브 이내 음정"으로 풀어 씁니다.', related: ['major-interval'], lessons: ['l2-quality'] },
  { id: 'augmented', ko: '증', en: 'Augmented', category: 'interval', short: '완전음정이나 장음정보다 반음 넓은 음정을 증음정이라고 합니다. 증3화음처럼 화음 이름에도 쓰입니다.', related: ['diminished', 'tritone'], lessons: ['l2-quality', 'l4-triad-types'] },
  { id: 'diminished', ko: '감', en: 'Diminished', category: 'interval', short: '완전음정이나 단음정보다 반음 좁은 음정을 감음정이라고 합니다. 감3화음, 감7화음처럼 화음 이름에도 쓰입니다.', related: ['augmented', 'secondary-leading-tone'], lessons: ['l2-quality', 'l4-triad-types', 'l10-passing-diminished'] },
  { id: 'tritone', ko: '트라이톤', en: 'Tritone', category: 'interval', short: '온음 3개, 곧 반음 6개 거리의 음정입니다. 증4도와 감5도를 함께 이르는 말입니다.', body: '도미넌트 7화음의 3음과 7음 사이가 트라이톤이며, 해결하려는 성격의 핵심으로 설명됩니다. 메탈에서는 어두운 긴장감을 만드는 재료로 자주 쓰입니다.', related: ['dominant', 'tritone-sub'], lessons: ['l2-quality', 'l8-functions'], tool: { to: '/explore/intervals?a=C4&b=F%234', label: 'C-F♯ 보기' } },
  { id: 'third', ko: '3도, 3음', en: 'Third', category: 'interval', short: '음정으로는 음이름 세 개에 걸친 거리를 말하고, 화음에서는 근음 위 3도에 있는 음을 말합니다. 3음이 장3도인지 단3도인지에 따라 화음의 장단이 정해집니다.', related: ['root', 'fifth'], lessons: ['l2-major-minor-third', 'l4-triads'] },
  { id: 'fifth', ko: '5도, 5음', en: 'Fifth', category: 'interval', short: '음정으로는 음이름 다섯 개에 걸친 거리를 말하고, 화음에서는 근음 위 5도에 있는 음을 말합니다. 완전5도는 반음 7개 거리입니다.', related: ['power-chord', 'root'], lessons: ['l4-triads', 'mg-power-chord'] },
  { id: 'compound-interval', ko: '복음정', en: 'Compound interval', category: 'interval', short: '옥타브보다 넓은 음정입니다. 예를 들어 9도는 2도에 옥타브를 더한 음정입니다.', related: ['extended-chord'], lessons: ['l2-compound'] },
  { id: 'inversion-interval', ko: '음정의 전위', en: 'Interval inversion', category: 'interval', short: '두 음의 위아래를 바꾸는 것을 말합니다. 원래 음정과 바꾼 음정의 도수를 더하면 9, 반음 수를 더하면 12가 되고, 장은 단으로, 증은 감으로 바뀝니다.', lessons: ['l2-compound'] },
  { id: 'consonance', ko: '협화음', en: 'Consonance', category: 'interval', short: '안정적으로 어울린다고 여겨지는 음정입니다. 완전1도, 완전5도, 완전8도와 3도, 6도가 여기에 속합니다.', related: ['dissonance'], lessons: ['l2-consonance'] },
  { id: 'dissonance', ko: '불협화음', en: 'Dissonance', category: 'interval', short: '긴장감이 있다고 여겨지는 음정입니다. 2도, 7도와 증음정, 감음정이 여기에 속하며, 어떻게 다루는지는 음악 양식에 따라 다릅니다.', related: ['consonance'], lessons: ['l2-consonance'] },

  // 음계와 조성
  { id: 'scale', ko: '음계', en: 'Scale', category: 'scale', short: '음을 높이 순서로 늘어놓은 것입니다. 음 사이의 간격 패턴이 그 음계의 성격을 정합니다.', related: ['major-scale', 'mode'], tool: { to: '/explore/scales', label: '음계 탐색기' } },
  { id: 'major-scale', ko: '장음계', en: 'Major scale', category: 'scale', short: '온음, 온음, 반음, 온음, 온음, 온음, 반음 순서로 이어지는 7음 음계입니다.', related: ['natural-minor', 'key-signature'], lessons: ['l3-major-scale'], tool: { to: '/explore/scales?root=C&type=major', label: 'C 장음계' } },
  { id: 'natural-minor', ko: '자연단음계', en: 'Natural minor', category: 'scale', short: '온음, 반음, 온음, 온음, 반음, 온음, 온음 순서로 이어지는 음계이며, 에올리안 선법과 같습니다.', related: ['harmonic-minor', 'melodic-minor', 'relative-key'], lessons: ['l3-minor-scales'] },
  { id: 'harmonic-minor', ko: '화성단음계', en: 'Harmonic minor', category: 'scale', short: '자연단음계의 7음을 반음 올려 이끎음을 만든 음계입니다. 그 결과 6음과 7음 사이가 증2도가 됩니다.', related: ['natural-minor', 'leading-tone'], lessons: ['l3-minor-scales'], tool: { to: '/explore/scales?root=A&type=harmonic-minor', label: 'A 화성단음계' } },
  { id: 'melodic-minor', ko: '가락단음계', en: 'Melodic minor', category: 'scale', short: '자연단음계의 6음과 7음을 반음씩 올린 음계입니다. 클래식에서는 올라갈 때만 쓰고 내려갈 때는 자연단음계로 돌아가지만, 재즈에서는 오르내릴 때 모두 같은 형태로 씁니다.', related: ['harmonic-minor'], lessons: ['l3-minor-scales'] },
  { id: 'mode', ko: '선법', en: 'Mode', category: 'scale', short: '같은 음 재료를 다른 음에서 시작해 그 음을 중심으로 삼은 음계입니다. 도리안, 프리지안, 리디안 등이 있습니다.', related: ['scale', 'chord-scale'], lessons: ['l3-modes'] },
  { id: 'pentatonic', ko: '펜타토닉', en: 'Pentatonic scale', category: 'scale', short: '다섯 음으로 된 음계입니다. 메이저 펜타토닉은 1 2 3 5 6도, 마이너 펜타토닉은 1 ♭3 4 5 ♭7도로 이루어집니다.', related: ['blues-scale'], lessons: ['l3-pentatonic-blues'], tool: { to: '/metal/guitar', label: '지판에서 보기' } },
  { id: 'blues-scale', ko: '블루스 스케일', en: 'Blues scale', category: 'scale', short: '마이너 펜타토닉에 ♭5를 더한 6음 음계입니다.', related: ['pentatonic'], lessons: ['l3-pentatonic-blues'] },
  { id: 'chromatic', ko: '반음계', en: 'Chromatic', category: 'scale', short: '12개의 반음을 모두 쓰는 음계입니다. 반음씩 움직이는 진행을 크로매틱하다고 말합니다.', tool: { to: '/explore/scales?root=C&type=chromatic', label: '반음계' } },
  { id: 'key', ko: '조', en: 'Key', category: 'scale', short: '중심이 되는 으뜸음과 음계의 종류로 정해지는 음악의 중심입니다. C장조, A단조처럼 부릅니다.', related: ['tonic', 'key-signature'], tool: { to: '/explore/circle-of-fifths', label: '5도권' } },
  { id: 'key-signature', ko: '조표', en: 'Key signature', category: 'scale', short: '악보 맨 앞에 붙여 곡 전체에 적용하는 ♯이나 ♭의 묶음입니다.', related: ['circle-of-fifths'], lessons: ['l3-major-scale'] },
  { id: 'relative-key', ko: '나란한조', en: 'Relative key', category: 'scale', short: '조표가 같은 장조와 단조의 관계를 말합니다. C장조와 A단조가 그 예이며, 관계조라고도 합니다.', related: ['parallel-key'], lessons: ['l3-minor-scales'] },
  { id: 'parallel-key', ko: '같은으뜸음조', en: 'Parallel key', category: 'scale', short: '으뜸음이 같은 장조와 단조의 관계를 말합니다. C장조와 C단조가 그 예이며, 동주조라고도 합니다.', related: ['relative-key', 'borrowed-chord'], lessons: ['l9-borrowed'] },
  { id: 'circle-of-fifths', ko: '5도권', en: 'Circle of fifths', category: 'scale', short: '조를 완전5도 간격으로 원 위에 늘어놓은 그림입니다. 조표의 개수와 서로 가까운 조를 한눈에 볼 수 있습니다.', related: ['key-signature'], tool: { to: '/explore/circle-of-fifths', label: '5도권' } },
  { id: 'tonic', ko: '으뜸음, 토닉', en: 'Tonic', category: 'scale', short: '조의 중심이 되는 음으로, 음계의 첫째 음입니다. 그 위에 쌓은 화음을 으뜸화음이라고 하고 I로 적습니다.', related: ['dominant', 'subdominant'], lessons: ['l3-major-scale', 'l8-functions'] },
  { id: 'leading-tone', ko: '이끎음', en: 'Leading tone', category: 'scale', short: '으뜸음보다 반음 아래에 있는 7음입니다. 으뜸음으로 끌려 올라가려는 성질이 강합니다.', related: ['harmonic-minor'], lessons: ['l3-major-scale'] },

  // 화음
  { id: 'chord', ko: '화음, 코드', en: 'Chord', category: 'chord', short: '동시에 울리는 여러 음을 말합니다. 보통 3도씩 쌓은 구조를 기준으로 이름을 붙입니다.', related: ['triad', 'seventh-chord'], lessons: ['l4-triads'], tool: { to: '/explore/chords', label: '코드 탐색기' } },
  { id: 'triad', ko: '3화음', en: 'Triad', category: 'chord', short: '근음, 3음, 5음 세 음으로 된 화음입니다. 장3화음, 단3화음, 증3화음, 감3화음 네 종류가 있습니다.', related: ['chord', 'root'], lessons: ['l4-triads', 'l4-triad-types'] },
  { id: 'root', ko: '근음', en: 'Root', category: 'chord', short: '화음을 3도씩 쌓을 때 맨 아래에 놓이는 기준 음입니다. 코드 이름의 첫 글자가 근음을 나타냅니다.', related: ['bass'], lessons: ['l4-triads'] },
  { id: 'bass', ko: '베이스', en: 'Bass', category: 'chord', short: '실제로 가장 낮게 울리는 음입니다. 자리바꿈한 화음에서는 근음과 다를 수 있습니다.', related: ['root', 'slash-chord', 'inversion'], lessons: ['l4-triads', 'l4-inversions'] },
  { id: 'sus-chord', ko: 'sus 코드', en: 'Suspended chord', category: 'chord', short: '3음 대신 2도나 4도를 넣은 화음입니다. 3음이 없으므로 장조인지 단조인지가 정해지지 않습니다.', usage: '클래식의 계류음(suspension)은 해결되는 비화성음을 뜻해 쓰임이 조금 다릅니다.', lessons: ['l4-triad-types'], tool: { to: '/explore/chords?c=Csus4', label: 'Csus4' } },
  { id: 'inversion', ko: '자리바꿈', en: 'Inversion', category: 'chord', short: '근음이 아닌 구성음을 맨 아래에 둔 배치를 말합니다. 3음이 맨 아래면 첫째 자리바꿈, 5음이면 둘째, 7음이면 셋째 자리바꿈입니다.', related: ['slash-chord', 'bass'], lessons: ['l4-inversions'], tool: { to: '/explore/chords?c=C&inv=1', label: '자리바꿈 보기' } },
  { id: 'slash-chord', ko: '슬래시 코드', en: 'Slash chord', category: 'chord', short: 'X/Y처럼 적는 코드이며, X 코드를 연주하면서 베이스로 Y 음을 둔다는 뜻입니다.', related: ['inversion', 'bass'], lessons: ['l4-inversions'] },
  { id: 'seventh-chord', ko: '7화음', en: 'Seventh chord', category: 'chord', short: '3화음 위에 7도 음을 더한 화음입니다. maj7, 7, m7, m7♭5, dim7 등이 있습니다.', usage: '클래식 화성학에서는 각각 장7화음, 속7화음, 단7화음, 반감7화음, 감7화음이라고 부릅니다.', lessons: ['l5-sevenths', 'l5-seventh-types'], tool: { to: '/explore/chords?c=Cmaj7', label: 'Cmaj7' } },
  { id: 'extended-chord', ko: '확장 화음', en: 'Extended chord', category: 'chord', short: '7화음 위에 9도, 11도, 13도를 계속 쌓아 올린 화음입니다.', related: ['tension', 'compound-interval'], lessons: ['l6-extensions'], tool: { to: '/explore/chords?c=Cmaj13', label: 'Cmaj13' } },
  { id: 'add-chord', ko: 'add 코드', en: 'Added-tone chord', category: 'chord', short: '7음 없이 특정 음만 더한 화음입니다. 예를 들어 Cadd9는 C, E, G에 D를 더한 화음입니다.', related: ['extended-chord'], lessons: ['l6-add-vs-extended'] },
  { id: 'tension', ko: '텐션', en: 'Tension', category: 'chord', short: '7화음 위에 더하는 9도, 11도, 13도 음과 그 변형을 말합니다. 코드의 기능은 그대로 두면서 색채를 더합니다.', usage: '재즈와 팝에서 쓰는 용어입니다. 클래식에서는 같은 음을 비화성음이나 9화음으로 설명하기도 합니다.', related: ['avoid-note', 'extended-chord'], lessons: ['l7-tensions'] },
  { id: 'avoid-note', ko: 'Avoid Note', en: 'Avoid note', category: 'chord', short: '코드가 지속되는 동안 길게 울리면 코드의 성격을 흐릴 수 있어 주의해서 쓰는 음입니다. 절대로 쓰면 안 된다는 규칙은 아니다.', related: ['tension', 'chord-scale'], lessons: ['l7-tensions'] },
  { id: 'voicing', ko: '보이싱', en: 'Voicing', category: 'chord', short: '화음의 구성음을 실제로 어떻게 배치할지 정하는 방법입니다. 어느 옥타브에 둘지, 어떤 순서로 쌓을지, 어떤 음을 뺄지를 정합니다.', related: ['inversion', 'drop-2', 'rootless-voicing'], lessons: ['l6-voicing', 'l10-drop2-rootless'], tool: { to: '/explore/chords?c=Cmaj7&v=drop2', label: '보이싱 바꾸기' } },
  { id: 'drop-2', ko: '드롭2', en: 'Drop 2 voicing', category: 'chord', short: '네 음을 한 옥타브 안에 모은 밀집 배치에서 위에서 두 번째 음을 한 옥타브 내린 보이싱입니다. Cmaj7의 C E G B는 G C E B가 됩니다.', related: ['voicing', 'rootless-voicing'], lessons: ['l6-voicing', 'l10-drop2-rootless'], tool: { to: '/explore/chords?c=Cmaj7&v=drop2', label: 'Cmaj7 드롭2' } },
  { id: 'rootless-voicing', ko: '루트리스 보이싱', en: 'Rootless voicing', category: 'chord', short: '근음을 빼고 3음과 7음에 9음, 13음 같은 텐션을 더한 보이싱입니다. 베이스 연주자가 근음을 맡을 때 쓰기 좋습니다.', body: '3음부터 쌓는 A형과 7음부터 쌓는 B형이 있고, A형의 아래 두 음을 한 옥타브 올리면 B형이 됩니다. ii-V-I에서 두 형태를 번갈아 쓰면 손을 조금만 움직여 코드를 이을 수 있습니다.', related: ['voicing', 'guide-tone', 'drop-2'], lessons: ['l6-voicing', 'l10-drop2-rootless'], tool: { to: '/explore/chords?c=Dm9&v=rootless', label: 'Dm9 루트리스' } },
  { id: 'guide-tone', ko: '가이드 톤', en: 'Guide tone', category: 'chord', short: '코드의 3음과 7음을 말합니다. Cmaj7, Cm7, C7은 3음과 7음만으로 구별되므로 보이싱에서 먼저 남깁니다.', body: 'ii-V-I처럼 근음이 완전5도씩 내려가는 진행에서는 가이드 톤이 그대로 머물거나 2도로 움직여 다음 코드의 가이드 톤으로 이어집니다.', related: ['rootless-voicing', 'voice-leading'], lessons: ['l10-drop2-rootless'] },
  { id: 'power-chord', ko: '파워코드', en: 'Power chord', category: 'chord', short: '근음과 완전5도, 필요하면 옥타브를 더해 만든 화음입니다. 3음이 없어 장단이 정해지지 않으며, E5처럼 적습니다.', related: ['fifth', 'palm-mute'], lessons: ['mg-power-chord'], tool: { to: '/explore/chords?c=E5', label: 'E5' } },
  { id: 'arpeggio', ko: '분산화음, 아르페지오', en: 'Arpeggio', category: 'chord', short: '화음의 구성음을 동시에 치지 않고 하나씩 차례로 연주하는 것입니다.' },

  // 화성과 진행
  { id: 'diatonic', ko: '다이어토닉', en: 'Diatonic', category: 'harmony', short: '조의 음계 안에 있는 음만 쓰는 것을 말합니다. 다이어토닉 코드는 음계의 각 음 위에 음계 안의 음으로 쌓은 코드입니다.', related: ['roman-numeral'], lessons: ['l8-diatonic'] },
  { id: 'roman-numeral', ko: '로마 숫자 분석', en: 'Roman numeral analysis', category: 'harmony', short: '코드가 조 안에서 몇 번째 음 위에 있는지를 I, ii, V 같은 로마 숫자로 나타내는 방법입니다. 대문자는 장화음, 소문자는 단화음을 뜻합니다.', related: ['diatonic', 'harmonic-function'], lessons: ['l8-diatonic'], tool: { to: '/lab/progression', label: '진행 실험실' } },
  { id: 'harmonic-function', ko: '화성 기능', en: 'Harmonic function', category: 'harmony', short: '코드가 진행 안에서 맡는 역할을 말합니다. 토닉 T, 서브도미넌트 SD, 도미넌트 D 세 가지로 나눕니다.', related: ['tonic', 'subdominant', 'dominant'], lessons: ['l8-functions'] },
  { id: 'dominant', ko: '딸림음, 도미넌트', en: 'Dominant', category: 'harmony', short: '음계의 5음, 또는 그 위에 쌓은 화음 V를 말합니다. 도미넌트 7화음은 장3화음 위에 단7도를 더한 화음입니다.', usage: '클래식에서는 딸림화음, 속7화음이라고 부르고, 재즈와 팝에서는 도미넌트, 도미넌트 세븐스라고 부릅니다.', related: ['tritone', 'secondary-dominant'], lessons: ['l5-sevenths', 'l8-functions'] },
  { id: 'subdominant', ko: '버금딸림음, 서브도미넌트', en: 'Subdominant', category: 'harmony', short: '음계의 4음, 또는 그 위에 쌓은 화음 IV를 말합니다. 기능으로 나눌 때는 IV와 ii를 같은 무리로 봅니다.', related: ['harmonic-function'], lessons: ['l8-functions'] },
  { id: 'cadence', ko: '종지', en: 'Cadence', category: 'harmony', short: '구절의 끝을 만드는 화음의 움직임입니다. 정격종지 V-I, 변격종지 IV-I, V에서 멈추는 반종지, V 다음에 vi로 가는 거짓종지가 있습니다.', lessons: ['l9-progressions'] },
  { id: 'secondary-dominant', ko: '세컨더리 도미넌트', en: 'Secondary dominant', category: 'harmony', short: '으뜸화음이 아닌 다른 다이어토닉 코드로 향하는 도미넌트 7화음입니다. V로 향하는 V7/V가 대표적인 예입니다.', usage: '클래식에서는 부속화음 또는 2차 딸림화음이라고 부릅니다.', related: ['dominant', 'secondary-leading-tone'], lessons: ['l9-secondary-dominant'] },
  { id: 'secondary-leading-tone', ko: '세컨더리 리딩톤', en: 'Secondary leading-tone chord', category: 'harmony', short: '으뜸화음이 아닌 다른 다이어토닉 코드로 향하는 이끎화음입니다. 목표 코드의 근음보다 반음 아래 음 위에 감3화음, 감7화음, 반감7화음을 쌓고, vii°7/V처럼 적습니다.', related: ['secondary-dominant', 'leading-tone', 'diminished', 'passing-chord'], lessons: ['l10-secondary-leading-tone', 'l10-passing-diminished'], tool: { to: '/explore/chords?c=F%23dim7', label: 'F♯dim7' } },
  { id: 'passing-chord', ko: '경과 화음', en: 'Passing chord', category: 'harmony', short: '두 다이어토닉 코드 사이를 이어 주며 지나가는 코드입니다. 예를 들어 Cmaj7과 Dm7 사이에 C♯dim7을 넣으면 베이스가 C, C♯, D로 이어집니다.', related: ['secondary-leading-tone', 'diminished'], lessons: ['l10-passing-diminished'] },
  { id: 'borrowed-chord', ko: '차용화음', en: 'Borrowed chord, modal interchange', category: 'harmony', short: '같은 으뜸음을 가진 다른 조나 선법에서 빌려 온 코드입니다. C장조에서 쓰는 Fm, A♭, B♭이 그 예입니다.', usage: '클래식에서는 준고유화음이라고 부릅니다.', related: ['parallel-key'], lessons: ['l9-borrowed'] },
  { id: 'tritone-sub', ko: '트라이톤 대리', en: 'Tritone substitution', category: 'harmony', short: '도미넌트 7화음을, 근음이 트라이톤만큼 떨어진 다른 도미넌트 7화음으로 바꾸는 것입니다. 예를 들어 G7 대신 D♭7을 씁니다.', related: ['tritone', 'dominant', 'reharmonization'], lessons: ['l10-tritone-sub', 'l10-reharmonization'] },
  { id: 'reharmonization', ko: '리하모니제이션', en: 'Reharmonization', category: 'harmony', short: '선율은 그대로 두고 아래의 화성을 바꾸는 기법입니다. 새 코드가 선율음을 구성음이나 텐션으로 받쳐 주는지 확인하며 고릅니다.', related: ['tritone-sub', 'secondary-dominant', 'diatonic'], lessons: ['l10-reharmonization'], tool: { to: '/lab/progression', label: '진행 실험실' } },
  { id: 'chord-scale', ko: '코드 스케일', en: 'Chord scale', category: 'harmony', short: '특정 코드 위에서 어울리는 음계를 말합니다. 텐션과 Avoid Note를 판단하는 기준으로 씁니다.', usage: '주로 버클리 계열의 재즈 교육에서 쓰는 개념입니다.', related: ['mode', 'tension'], lessons: ['l7-tensions'] },
  { id: 'voice-leading', ko: '성부 진행', en: 'Voice leading', category: 'harmony', short: '화음이 바뀔 때 각 성부가 어떻게 움직이는지를 말합니다. 가까운 음으로 부드럽게 잇는 것이 기본입니다.', related: ['guide-tone'], lessons: ['l10-drop2-rootless'] },
  { id: 'pedal-point', ko: '페달 포인트', en: 'Pedal point', category: 'harmony', short: '위의 화음이 바뀌는 동안 한 음, 주로 베이스 음을 계속 유지하는 기법입니다. 메탈 리프에서 개방현을 반복해 치는 것도 여기에 해당합니다.', tool: { to: '/metal/riff-lab', label: '리프 실험실' } },

  // 리듬과 악보
  { id: 'beat', ko: '박', en: 'Beat', category: 'rhythm', short: '음악에서 일정하게 반복되는 맥박입니다. 발로 박자를 맞출 때 한 번 구르는 단위가 한 박입니다.', related: ['bpm', 'time-signature'], lessons: ['l11-rhythm-basics'] },
  { id: 'bpm', ko: 'BPM', en: 'Beats per minute', category: 'rhythm', short: '1분 동안 들어가는 박의 수로, 템포를 숫자로 나타냅니다.', related: ['beat'], lessons: ['l11-rhythm-basics'], tool: { to: '/lab/metronome', label: '메트로놈' } },
  { id: 'time-signature', ko: '박자표', en: 'Time signature', category: 'rhythm', short: '한 마디에 박이 몇 개 있고 한 박을 어떤 음표로 세는지를 나타내는 표시입니다. 4/4, 3/4, 6/8처럼 적습니다.', related: ['beat'], lessons: ['l11-rhythm-basics'] },
  { id: 'tab', ko: '타브 악보', en: 'Tablature', category: 'rhythm', short: '기타 줄과 프렛 번호로 연주 위치를 적는 악보입니다. 음 길이 정보는 보통 부족합니다.', tool: { to: '/metal/riff-lab', label: '리프 실험실' } },

  // 기타와 메탈
  { id: 'tuning', ko: '튜닝', en: 'Tuning', category: 'guitar', short: '각 줄의 개방현 음높이를 정하는 것입니다. 기타 표준 튜닝은 낮은 줄부터 E A D G B E입니다.', related: ['drop-tuning'], tool: { to: '/metal/guitar', label: '기타 지판' } },
  { id: 'drop-tuning', ko: '드롭 튜닝', en: 'Drop tuning', category: 'guitar', short: '가장 낮은 줄만 온음 내린 튜닝입니다. Drop D는 D A D G B E가 되어, 낮은 세 줄에서 한 손가락으로 파워코드를 잡을 수 있습니다.', related: ['tuning', 'power-chord'], tool: { to: '/metal/guitar', label: '튜닝 바꿔 보기' } },
  { id: 'palm-mute', ko: '팜 뮤트', en: 'Palm muting', category: 'guitar', short: '피킹하는 손의 날을 브리지 근처 줄에 살짝 대어 소리를 짧고 단단하게 만드는 기법입니다.', related: ['power-chord', 'riff'], tool: { to: '/metal/techniques/palm-muting', label: '연주 기법' } },
  { id: 'riff', ko: '리프', en: 'Riff', category: 'guitar', short: '곡의 뼈대가 되는 짧고 반복되는 악구입니다. 록과 메탈에서 특히 중요합니다.', related: ['power-chord', 'palm-mute'], tool: { to: '/metal/riff-lab', label: '리프 실험실' } },
];

export const TERM_MAP: Record<string, Term> = Object.fromEntries(TERMS.map((t) => [t.id, t]));
