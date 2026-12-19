/**
 * 전곡 모드에서 파트마다 보여 주는 가사 첫머리
 *
 * 가사는 파트 첫머리 세 글자까지만 싣고, 뒤가 이어지면 ~ 를 붙인다. 파트 중간 가사는 싣지 않는다.
 * 곡 화면의 Ultimate Guitar 사용자 채보에 한글로 적힌 가사에서 파트마다 첫 줄을 가져왔다.
 * 채보 가사가 로마자로만 적힌 곡은 원래 글자를 확인할 수 없어, 곡 구간에 이미 실린 첫머리를 처음 나오는 같은 이름 파트에만 붙였다.
 * 값이 없는 파트는 연주만 있거나 확인할 자료가 없는 곳이다. 순서는 full.ts 의 parts 와 같다.
 */
export const FULL_CUES: Record<string, (string | null)[]> = {
  'ipchun': ['얼어붙~', '바삐 오~', '아슬히~', '아슬히~', '아슬히~', '이 벅찬~'],
  'landing-in-love': ['영원을~', '그곳의~', null, '아파했~', '아아아~'],
  'mirror': [null, '어젯밤~', '맞은 편~', '작은 방~', '젖은 머~', '맞은 편~'],
  'even-if-you-leave': [null, '주워야~', '손가락~', '나는 나~', null, '뒤돌아~', '나는 나~', '나도 알~', null, '나는 나~'],
  'goldfish': [null, '날 부쉈~', '긴 꿈을~', '파란 하~', null, '먹먹한~', '긴 꿈을~', '파란 하~', null],
  'home': ['우 우 우', null, '우린 여~', '부서진~', '다시 지~', '우~ 우~', '울먹이~', '공허한~', '다시 지~', '다툼 절~', '다시 지~', '우~ 우~'],
  'the-compass': [null, '모르겠~', '한 걸음~', '무섭게~', '지키고~', '알고 싶~', '맞잡은~', '무섭게~', '지키고~'],
  'no-pain': [null, '내가 만~', 'No p~', null, '태양에~', 'No p~', null],
  'love': [null, '사람 사~', null, '나의 작~', null, null, null, null, null],
  'forest': [null, '난 저기~', '길을 터~', '아, 숲~', null, '난 저기~', '길을 터~', '아, 숲~', null],
  'for-lovers-who-hesitate': ['나는 읽~', null, '그러다~', null, null, '피고 지~', null],
  'autumn-night': [null, '머나먼~', '새까만~', null, null, null, null, null],
  'congratulations': ['이제는~', 'Con~', '어때 그~', null],
  'time-of-our-life': [null, '솔직히~', null, '아름다~', null, null, null, null, null, null, null, null],
  'good-night-good-dream': ['저 많은~', '그댄 나~', '시월의~', '그댄 나~', '까만 밤~', '나는 그~'],
  'gondry': [null, '새벽 그~', null, '반쯤 뜬~', null, '어제도~', null, null],
};
