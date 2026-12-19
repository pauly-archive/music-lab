/**
 * 권리자 또는 유통사가 공개한 원곡 영상/음원. 2026-12-19 공식 아티스트 채널, 배급사 또는 YouTube 제공 음원 확인.
 * 사이트에서 음원을 내려받거나 가공하지 않고 YouTube의 표준 플레이어에 재생을 맡긴다.
 */
export const OFFICIAL_RECORDINGS: Partial<Record<string, { videoId: string; channel: string }>> = {
  'landing-in-love': { videoId: 'h0KIWaUEIgQ', channel: '한로로 HANRORO' },
  'ipchun': { videoId: 'pNi9PjmbUrI', channel: '한로로 HANRORO' },
  'zero-plus-zero': { videoId: '_Ngk-DCHfD0', channel: '한로로 HANRORO' },
  'mirror': { videoId: '_TnsZ71zaxU', channel: '한로로 HANRORO' },
  'even-if-you-leave': { videoId: 'PQPV3qMbd5M', channel: 'POCLANOS' },
  'goldfish': { videoId: 'dAgY7zUqd8E', channel: '한로로 HANRORO' },
  'home': { videoId: 'U4-cz9NHQv4', channel: '한로로 HANRORO' },
  'the-compass': { videoId: '4JwkYsfKRKM', channel: '한로로 HANRORO' },
  'good-night-good-dream': { videoId: 'H2ncCtw2YxA', channel: 'NERD CONNECTION' },
  'everything': { videoId: 'Aq_gsctWHtQ', channel: 'SEOUL MUSIC' },
  'gondry': { videoId: 'vn71vLqvjVc', channel: 'HYUKOH' },
  'forest': { videoId: '8kQH_bBMrMQ', channel: 'NHN BUGS 제공 공식 음원' },
  'no-pain': { videoId: 'JaIMSzE5yLA', channel: 'Silica Gel 실리카겔' },
  'for-lovers-who-hesitate': { videoId: 'GpQ222I1ULc', channel: '잔나비 JANNABI' },
  'autumn-night': { videoId: 'pBSyRQYYhMI', channel: '잔나비 JANNABI' },
  'seasons': { videoId: 'g19EuryzWbE', channel: 'wave to earth 공식 음원' },
  'love': { videoId: 'QX2dqXr8mOU', channel: 'The Orchard Enterprises 제공 공식 음원' },
  'congratulations': { videoId: 'x3sFsHrUyLQ', channel: 'JYP Entertainment' },
  'time-of-our-life': { videoId: 'vnS_jn2uibs', channel: 'JYP Entertainment' },
  'pretender': { videoId: 'TQ8WlA2GXbk', channel: 'OFFICIAL HIGE DANDISM' },
  'robinson': { videoId: '51CH3dPaWXc', channel: 'spitzclips' },
  'takane-no-hanako-san': { videoId: 'SII-S-zCg-c', channel: 'back number' },
  'event-horizon': { videoId: 'BBdC1rl5sKY', channel: 'YOUNHA OFFICIAL' },
};

export const officialWatchUrl = (videoId: string): string => `https://www.youtube.com/watch?v=${videoId}`;
