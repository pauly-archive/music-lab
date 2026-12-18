/**
 * 기타 장비
 *
 * 연도, 제조사 등 사실 정보는 영어 위키백과와 제조사 공식 페이지에서 확인했다 (2026-12-17).
 * 제품 사진은 권리 확인이 어려워 싣지 않고, 공식 페이지 링크로 대신한다.
 * 장비 설명은 일반적인 경향이며, 같은 종류라도 제품마다 소리와 구조가 다르다.
 */
import type { Source } from './types';

export interface GearItem {
  id: string;
  name: string;
  nameKo: string;
  summary: string;
  details?: string[];
  /** 메탈, 록에서의 쓰임 (경향일 뿐 규칙이 아니다) */
  usage?: string;
  sources?: Source[];
}

export interface GearGroup {
  id: string;
  title: string;
  intro: string;
  items: GearItem[];
}

const wp = (title: string): Source => ({ label: `Wikipedia: ${title.replace(/_/g, ' ')}`, url: `https://en.wikipedia.org/wiki/${title}` });

export const GEAR: GearGroup[] = [
  {
    id: 'guitars',
    title: '기타 형태',
    intro: '바디 모양과 구조에 따라 부르는 이름입니다. 브랜드마다 비슷한 형태의 모델을 만듭니다.',
    items: [
      {
        id: 'strat',
        name: 'Stratocaster',
        nameKo: '스트라토캐스터 (스트랫)',
        summary: 'Fender가 1952 ~ 1954년에 설계하고 1954년부터 생산한 더블 컷어웨이 기타입니다. 싱글코일 픽업 3개와 트레몰로 브리지가 기본 구성입니다.',
        details: ['몸에 닿는 뒷면을 깎아 착용감을 높였습니다', '트레몰로 없는 모델도 있습니다'],
        usage: 'Ritchie Blackmore, Yngwie Malmsteen 등 하드 록, 네오클래시컬 기타리스트가 사용했습니다.',
        sources: [wp('Fender_Stratocaster'), wp('Ritchie_Blackmore'), wp('Yngwie_Malmsteen')],
      },
      {
        id: 'tele',
        name: 'Telecaster',
        nameKo: '텔레캐스터',
        summary: '1950년 Broadcaster라는 이름으로 나온 Fender 기타입니다. 자매 모델 Esquire와 함께 처음으로 대량 생산되어 상업적으로 성공한 솔리드 바디 일렉트릭 기타입니다.',
        sources: [wp('Fender_Telecaster')],
      },
      {
        id: 'les-paul',
        name: 'Les Paul',
        nameKo: '레스폴',
        summary: 'Gibson이 1952년 처음 판매한 솔리드 바디 기타입니다. 마호가니 바디와 메이플 탑, 싱글 컷어웨이, 픽업 2개가 대표 구성입니다.',
        details: ['처음에는 P-90 픽업 2개, 1957년 험버커 추가', '셋인 넥(접착식 넥)'],
        sources: [wp('Gibson_Les_Paul')],
      },
      {
        id: 'flying-v',
        name: 'Flying V',
        nameKo: '플라잉 브이',
        summary: 'Gibson이 1958년 내놓은 V자 바디 기타입니다. 첫 생산분은 100대도 팔리지 않았지만 이후 록, 메탈 연주자들이 사용했습니다.',
        usage: 'Yngwie Malmsteen도 경력 초기에 Gibson Flying V를 썼습니다.',
        sources: [wp('Gibson_Flying_V'), wp('Yngwie_Malmsteen')],
      },
      {
        id: 'superstrat',
        name: 'Superstrat',
        nameKo: '슈퍼스트랫',
        summary: '스트랫과 비슷하지만 높은 프렛 접근성, 험버커 픽업, 로킹 비브라토(주로 Floyd Rose) 등을 더한 기타를 부르는 이름입니다. 공식 정의는 없습니다.',
        details: ['더 뾰족한 바디와 깊은 컷어웨이', '프렛 수 증가', '넥 접합부를 깎아 하이 프렛 접근성을 높임'],
        usage: 'Eddie Van Halen 등이 이 개념을 개척한 사람으로 언급됩니다.',
        sources: [wp('Superstrat')],
      },
      {
        id: 'extended',
        name: '7-string, 8-string',
        nameKo: '7현, 8현 기타 (확장음역 기타)',
        summary: '6현 기타에 낮은 줄(보통 B, 8현은 F#)을 더한 기타입니다. 더 낮은 음역을 쓸 수 있습니다.',
        details: [
          'Ibanez Universe(1990)는 처음으로 대량 생산된 솔리드 바디 7현 일렉트릭 기타입니다',
          '8현 기타는 Meshuggah의 영향으로 메탈 밴드 사이에서 인기를 얻었습니다',
          'John Petrucci는 7현 기타를 자주 씁니다',
        ],
        sources: [wp('Seven-string_guitar'), wp('Eight-string_guitar'), wp('Ibanez_Universe'), wp('John_Petrucci')],
      },
    ],
  },
  {
    id: 'pickups',
    title: '픽업',
    intro: '픽업은 줄의 진동을 전기 신호로 바꾸는 장치입니다. 대부분의 일렉트릭 기타는 자석과 코일로 된 마그네틱 픽업을 씁니다.',
    items: [
      { id: 'single', name: 'Single-coil', nameKo: '싱글코일', summary: '코일이 하나인 픽업입니다. 밝고 선명하지만 전원 잡음(험)이 생기기 쉽습니다.', sources: [wp('Pickup_(music_technology)')] },
      {
        id: 'humbucker',
        name: 'Humbucker',
        nameKo: '험버커',
        summary: '코일 두 개로 잡음을 상쇄하는 픽업입니다. 이름이 "험(hum)을 막습니다"는 뜻입니다. 일반적으로 출력이 크고 소리가 두껍습니다.',
        usage: '하이게인 사운드와 잘 맞아 메탈 기타에 많이 달립니다.',
        sources: [wp('Humbucker')],
      },
      { id: 'p90', name: 'P-90', nameKo: 'P-90', summary: 'Gibson이 1946년부터 만든 싱글코일 픽업입니다. 넓고 얕은 보빈으로 험버커와 펜더식 싱글코일의 중간 소리로 평가됩니다.', sources: [wp('P-90')] },
      {
        id: 'active-passive',
        name: 'Active / Passive',
        nameKo: '액티브, 패시브',
        summary: '패시브 픽업은 전원 없이 자석과 코일만으로 신호를 만듭니다. 액티브 픽업은 전자 회로(프리앰프)가 들어 있어 신호를 걸러 내거나 키울 수 있습니다.',
        details: ['액티브의 가장 큰 단점은 회로를 돌릴 배터리가 필요하다는 점입니다'],
        sources: [wp('Pickup_(music_technology)')],
      },
      { id: 'position', name: 'Neck / Bridge', nameKo: '넥 픽업, 브리지 픽업', summary: '넥 쪽은 부드럽고 두꺼운 소리, 브리지 쪽은 밝고 단단한 소리가 납니다. 관례적으로 브리지 픽업을 리드 픽업, 넥 픽업을 리듬 픽업이라 부르지만 실제 쓰임은 연주자마다 다릅니다. 셀렉터 스위치로 고릅니다.', sources: [wp('Pickup_(music_technology)')] },
    ],
  },
  {
    id: 'bridges',
    title: '브리지',
    intro: '줄을 바디에 고정하고 줄 길이(스케일)의 끝을 정하는 부품입니다.',
    items: [
      { id: 'fixed', name: 'Fixed', nameKo: '고정 브리지', summary: '움직이지 않는 브리지입니다. 튜닝이 안정적이고 줄 교체가 쉽습니다. 웜미 바를 쓸 수 없습니다.', sources: [wp('Bridge_(instrument)')] },
      { id: 'tremolo', name: 'Tremolo (Vibrato)', nameKo: '트레몰로 브리지', summary: '바(암)로 음높이를 바꿀 수 있는 브리지입니다. 이름은 트레몰로지만 실제로는 음높이를 흔드는 비브라토 장치입니다.', sources: [wp('Vibrato_systems_for_guitar')] },
      {
        id: 'floyd-rose',
        name: 'Floyd Rose',
        nameKo: '플로이드 로즈',
        summary: 'Floyd D. Rose가 1976년 발명한 최초의 로킹 비브라토입니다. 너트와 브리지 두 곳에서 줄을 잠가 큰 음높이 변화 뒤에도 튜닝이 유지됩니다.',
        usage: '1980년대 Eddie Van Halen, Joe Satriani, Steve Vai 등을 통해 널리 쓰였습니다.',
        sources: [wp('Floyd_Rose')],
      },
      { id: 'locking', name: 'Locking system', nameKo: '로킹 시스템', summary: '줄을 나사로 고정해 튜닝이 덜 틀어지게 하는 구조입니다. 로킹 너트, 로킹 튜너 등이 있습니다. 줄 교체와 튜닝 변경은 더 번거롭습니다.', sources: [wp('Vibrato_systems_for_guitar'), wp('Floyd_Rose')] },
    ],
  },
  {
    id: 'amps',
    title: '앰프',
    intro: '기타 신호를 키우고 소리를 만드는 장치입니다. 프리앰프에서 게인(왜곡 정도)과 음색을 만들고 파워앰프와 스피커로 소리를 냅니다.',
    items: [
      { id: 'channels', name: 'Clean / Crunch / High-gain', nameKo: '클린, 크런치, 하이게인 채널', summary: '클린은 왜곡이 거의 없는 소리, 크런치는 살짝 찌그러진 소리, 하이게인은 강하게 왜곡된 소리입니다. 많은 앰프가 채널을 나누어 제공합니다.', sources: [wp('Guitar_amplifier')] },
      { id: 'tube', name: 'Tube', nameKo: '진공관 앰프', summary: '진공관으로 신호를 증폭합니다. 음량을 올릴수록 자연스럽게 찌그러지는 특성이 있습니다. 무겁고 관리가 필요합니다.', sources: [wp('Guitar_amplifier'), wp('Valve_amplifier')] },
      { id: 'solid', name: 'Solid-state', nameKo: '솔리드 스테이트 앰프', summary: '트랜지스터 회로로 증폭합니다. 가볍고 내구성이 좋으며 값이 싼 편입니다.', sources: [wp('Guitar_amplifier')] },
      {
        id: 'modeling',
        name: 'Modeling / Profiling',
        nameKo: '모델링, 프로파일링 앰프',
        summary: '디지털 처리로 여러 앰프와 이펙트 소리를 흉내 냅니다. 2011년 나온 Kemper Profiler는 실제 앰프, 캐비닛, 마이크 설정을 캡처(프로파일링)하는 방식을 처음 선보였습니다.',
        sources: [wp('Kemper_Profiler')],
      },
    ],
  },
  {
    id: 'effects',
    title: '이펙트',
    intro: '신호 경로에 넣어 소리를 바꾸는 장치입니다. 페달 형태와 멀티 이펙터, 소프트웨어 형태가 있습니다.',
    items: [
      { id: 'distortion', name: 'Distortion', nameKo: '디스토션', summary: '신호를 강하게 잘라 찌그러뜨립니다. 메탈의 두꺼운 소리의 기본입니다.', sources: [wp('Distortion_(music)')] },
      { id: 'overdrive', name: 'Overdrive', nameKo: '오버드라이브', summary: '앰프를 크게 올렸을 때처럼 부드럽게 찌그러뜨립니다. 하이게인 앰프 앞에 넣어 소리를 단단하게 다듬는 용도로도 씁니다.', sources: [wp('Distortion_(music)')] },
      { id: 'fuzz', name: 'Fuzz', nameKo: '퍼즈', summary: '아주 거칠고 강한 왜곡입니다. 고장 난 장비에서 나던 소리에서 출발했고, 1960년대부터 퍼즈박스 페달로 재현되었습니다.', sources: [wp('Distortion_(music)')] },
      { id: 'compressor', name: 'Compressor', nameKo: '컴프레서', summary: '큰 소리는 줄이고 작은 소리는 키워 음량 차이를 줄입니다.', sources: [wp('Effects_unit'), wp('Dynamic_range_compression')] },
      {
        id: 'noise-gate',
        name: 'Noise Gate',
        nameKo: '노이즈 게이트',
        summary: '정해 둔 크기(threshold)보다 작은 신호를 줄이거나 막습니다. 하이게인에서 연주하지 않을 때의 잡음을 없애 짧게 끊는 리프를 깔끔하게 만듭니다.',
        sources: [wp('Noise_gate')],
      },
      { id: 'delay', name: 'Delay', nameKo: '딜레이', summary: '소리를 일정 시간 뒤에 반복합니다. 솔로를 풍성하게 합니다.', sources: [wp('Effects_unit'), wp('Delay_(audio_effect)')] },
      { id: 'reverb', name: 'Reverb', nameKo: '리버브', summary: '공간의 울림을 더합니다.', sources: [wp('Effects_unit'), wp('Reverberation')] },
      { id: 'chorus', name: 'Chorus', nameKo: '코러스', summary: '살짝 음높이가 흔들리는 복사본을 섞어 소리를 넓게 합니다. 클린 톤에서 많이 씁니다.', sources: [wp('Effects_unit'), wp('Chorus_(audio_effect)')] },
      { id: 'wah', name: 'Wah', nameKo: '와우', summary: '페달로 강조되는 주파수를 움직여 "와우" 하는 소리를 만듭니다.', sources: [wp('Effects_unit'), wp('Wah-wah_pedal')] },
      { id: 'eq', name: 'EQ', nameKo: '이퀄라이저', summary: '주파수 대역별 크기를 조절합니다. 메탈에서는 중음역을 깎거나 살리는 설정이 소리 차이를 크게 만듭니다.', sources: [wp('Effects_unit'), wp('Audio_equalization')] },
    ],
  },
  {
    id: 'concepts',
    title: '용어와 개념',
    intro: '장비를 고르거나 관리할 때 자주 만나는 말입니다.',
    items: [
      { id: 'oem', name: 'OEM', nameKo: 'OEM (주문자 상표 부착 생산)', summary: '설계와 사양은 주문한 회사(브랜드)가 정하고, 생산은 다른 공장이 맡아 브랜드 이름으로 납품하는 방식입니다.', sources: [wp('Original_equipment_manufacturer')] },
      { id: 'odm', name: 'ODM', nameKo: 'ODM (제조자 개발 생산)', summary: '제조 회사가 설계와 개발까지 맡고, 브랜드는 그 제품을 자기 이름으로 판매하는 방식입니다.', sources: [wp('Original_design_manufacturer')] },
      { id: 'brand', name: 'Brand vs Manufacturer', nameKo: '브랜드와 제조사', summary: '기타에 적힌 브랜드와 실제로 만든 공장이 다를 수 있습니다. 같은 브랜드라도 생산 국가와 공장에 따라 라인업이 나뉩니다.', sources: [wp('Original_equipment_manufacturer'), wp('Original_design_manufacturer')] },
      { id: 'licensed', name: 'Genuine / Licensed', nameKo: '정품과 라이선스 제품', summary: '라이선스 제품은 원 브랜드의 허가를 받아 다른 회사가 만든 제품입니다. 허가 없이 모양과 로고를 베낀 위조품과는 다릅니다.', sources: [wp('Counterfeit_consumer_good')] },
      { id: 'signature', name: 'Signature model', nameKo: '시그니처 모델', summary: '특정 연주자와 함께 설계하거나 그 연주자의 사양을 반영해 이름을 붙인 제품입니다. 같은 이름 아래에도 고가 모델과 보급형 모델이 함께 있는 경우가 많습니다.', sources: [{ label: 'Ibanez, Steve Vai 아티스트 페이지', url: 'https://www.ibanez.com/usa/artists/detail/213.html' }] },
      { id: 'config', name: 'Pickup configuration', nameKo: '픽업 구성 (HH, HSS, SSS)', summary: 'H는 험버커, S는 싱글코일입니다. 보통 브리지 쪽부터 넥 쪽 순서로 적습니다. 예를 들어 HSS는 브리지 험버커와 싱글코일 둘입니다.', sources: [wp('Pickup_(music_technology)'), wp('Superstrat')] },
      { id: 'gauge', name: 'String gauge', nameKo: '줄 굵기 (게이지)', summary: '보통 1번 줄 굵기를 1/1000인치 단위로 부릅니다. 예를 들어 10은 0.010인치입니다. 굵을수록 같은 음에서 장력이 높습니다.', details: ['튜닝을 낮추면 장력이 줄어 줄이 출렁이므로 더 굵은 줄을 쓰는 경우가 많습니다', '7, 8현이나 Drop B처럼 낮은 튜닝은 굵은 세트나 긴 스케일 기타를 쓰기도 합니다'], sources: [wp('String_(music)')] },
      { id: 'tension', name: 'Tension', nameKo: '장력', summary: '줄이 당겨지는 힘입니다. 같은 줄이라면 음이 높을수록, 스케일(줄 길이)이 길수록 커집니다. 장력이 바뀌면 넥이 휘는 정도도 바뀝니다.', sources: [wp('String_(music)'), wp('Scale_length_(string_instruments)')] },
      { id: 'setup', name: 'Setup', nameKo: '셋업', summary: '넥 휨(트러스 로드), 줄 높이(액션), 인토네이션, 픽업 높이를 조절해 연주성을 맞추는 일입니다. 줄 굵기나 튜닝을 바꾸면 다시 맞춰야 할 수 있습니다.', sources: [wp('Truss_rod'), wp('Action_(music)'), wp('Intonation_(music)')] },
      { id: 'intonation', name: 'Intonation', nameKo: '인토네이션', summary: '높은 프렛에서도 음정이 맞도록 브리지 새들 위치로 줄 길이를 조절하는 것입니다. 12프렛 음과 12프렛 하모닉스(또는 개방현 옥타브)를 비교해 맞춥니다.', sources: [wp('Intonation_(music)')] },
      { id: 'action', name: 'Action', nameKo: '액션 (줄 높이)', summary: '프렛과 줄 사이의 높이입니다. 낮으면 누르기 쉽지만 줄이 프렛에 닿아 잡음(버징)이 날 수 있습니다.', sources: [wp('Action_(music)')] },
      { id: 'cable', name: 'Cable', nameKo: '케이블', summary: '기타와 앰프, 이펙트를 잇는 선입니다. 패시브 픽업은 케이블이 길수록 고음이 줄어드는 경향이 있습니다.', sources: [wp('Pickup_(music_technology)'), wp('Phone_connector_(audio)')] },
      { id: 'interface', name: 'Audio interface', nameKo: '오디오 인터페이스', summary: '기타 신호를 컴퓨터로 보내는 장치입니다. 기타는 하이 임피던스(Hi-Z, Inst) 입력에 꽂습니다.', sources: [wp('Audio_interface')] },
      { id: 'amp-sim', name: 'Amp simulator', nameKo: '앰프 시뮬레이터', summary: '컴퓨터나 기기 안에서 앰프와 캐비닛 소리를 흉내 내는 소프트웨어, 하드웨어입니다. 오디오 인터페이스와 함께 쓰면 앰프 없이 녹음할 수 있습니다.', sources: [wp('Amplifier_modeling'), wp('Guitar_amplifier')] },
    ],
  },
];

/**
 * 제조사 공식 정보로 확인한 시그니처 모델 예시
 * Ibanez 공식 사이트의 Steve Vai 아티스트 페이지(2026-12-17 확인)에 표시된 목록.
 * 목록은 시기와 국가별 사이트에 따라 바뀔 수 있다.
 */
export const SIGNATURE_EXAMPLE = {
  artist: 'steve-vai',
  maker: 'Ibanez',
  page: 'https://www.ibanez.com/usa/artists/detail/213.html',
  listing: 'https://www.ibanez.com/usa/artists/category/electric_guitars/',
  lines: [
    { line: 'JEM', models: ['JEM77P', 'JEM7VP', 'JEMJR', 'JEMJRL', 'JEMJRSP'], note: '1987년에 처음 생산되었습니다. Vai가 공동 설계했고, 1980년대 초 슈퍼스트랫 기타의 영향을 크게 받았습니다. 일부 하위 모델은 대량 생산됩니다.' },
    { line: 'UV (Universe)', models: ['UV70P'], note: '7현 JEM에 해당하는 모델입니다. 1990년 처음 출시된, 처음으로 대량 생산된 솔리드 바디 7현 일렉트릭 기타입니다.' },
    { line: 'PIA', models: ['PIA3761', 'PIA3761C', 'PIA77BON2'], note: 'Ibanez 아티스트 목록에 PIA, JEM, UV로 함께 표시됩니다.' },
  ],
  sources: [
    { label: 'Ibanez: Steve Vai', url: 'https://www.ibanez.com/usa/artists/detail/213.html' },
    wp('Ibanez_JEM'),
    wp('Ibanez_Universe'),
    wp('Steve_Vai'),
  ] as Source[],
};
