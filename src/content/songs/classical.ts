/** 퍼블릭 도메인 작곡과 CC0 공개 연주 자료를 별도로 관리한다. */
export interface ClassicalPiece {
  id: string;
  title: string;
  form: string;
  key: string;
  meter: string;
  duration: number;
  audioUrl: string;
  recordingSource: string;
  points: { title: string; body: string }[];
}

export const CLASSICAL_COMPOSER = '요한 제바스티안 바흐 (J. S. Bach)';
export const CLASSICAL_COLLECTION = '평균율 클라비어곡집 1권, BWV 846';
export const CLASSICAL_PERFORMER = 'Kimiko Ishizaka';
export const CLASSICAL_LICENSE = 'CC0 1.0';
export const CLASSICAL_LICENSE_URL = 'https://creativecommons.org/publicdomain/zero/1.0/';
export const CLASSICAL_SCORE_SOURCE = 'https://commons.wikimedia.org/wiki/File:Bach-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.pdf';
export const CLASSICAL_SCORE_URL = 'https://upload.wikimedia.org/wikipedia/commons/b/be/Bach-_Well-Tempered_Clavier%2C_Book_1_-_01_Prelude_No._1_in_C_major%2C_BWV_846.pdf';

export const CLASSICAL_PIECES: ClassicalPiece[] = [
  {
    id: 'bach-bwv846-prelude',
    title: '전주곡 1번, BWV 846',
    form: '전주곡',
    key: 'C 장조',
    meter: '4/4',
    duration: 163,
    audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b6/Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier%2C_Book_1_-_01_Prelude_No._1_in_C_major%2C_BWV_846.ogg',
    recordingSource: 'https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg',
    points: [
      { title: '분산화음', body: '첫 마디는 C 장조의 구성음 C, E, G를 한꺼번에 누르지 않고 펼쳐 연주합니다. 이 반복되는 음형을 따라가며 화음이 바뀌는 소리를 듣습니다.' },
      { title: '화성 진행', body: '일정한 분산화음 위에서 베이스와 위쪽 음이 이동합니다. 원본 악보를 보며 화음의 긴장과 해결을 비교합니다.' },
    ],
  },
  {
    id: 'bach-bwv846-fugue',
    title: '푸가 1번, BWV 846',
    form: '푸가',
    key: 'C 장조',
    meter: '4/4',
    duration: 116,
    audioUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/e1/Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier%2C_Book_1_-_02_Fugue_No._1_in_C_major%2C_BWV_846.ogg',
    recordingSource: 'https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_02_Fugue_No._1_in_C_major,_BWV_846.ogg',
    points: [
      { title: '주제와 응답', body: '처음 나온 주제가 다른 성부로 옮겨 가며 음악이 이어집니다. 주제가 다시 들어오는 위치를 악보에서 찾습니다.' },
      { title: '4성부 대위법', body: '네 성부가 각자의 선율을 유지하면서 함께 울립니다. 한 성부를 골라 끝까지 따라 듣고 다른 성부와 어떻게 맞물리는지 살펴봅니다.' },
    ],
  },
];
