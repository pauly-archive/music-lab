/**
 * 기타 장비 그림
 *
 * 장비 화면의 묶음마다 한 장씩 직접 그린 단순한 그림이다. 특정 제품의 사진이나 도면을 본뜨지 않았고,
 * 형태를 구분할 수 있을 만큼만 도형으로 그렸다. 그림의 부분을 누르면 onPick 으로 장비 id 를 알려 주고,
 * selected 와 같은 id 의 부분은 강조색으로 칠한다.
 */
import type { ReactNode } from 'react';

interface Props {
  group: string;
  selected: string | null;
  onPick: (id: string) => void;
  names: Record<string, string>;
}

interface Ctx extends Props {
  stroke: (id: string) => string;
  fill: (id: string) => string;
  width: (id: string) => number;
}

/** 누를 수 있는 그림 조각 */
function Pick({ id, ctx, children, label }: { id: string; ctx: Ctx; children: ReactNode; label?: string }) {
  const on = ctx.selected === id;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label ?? ctx.names[id] ?? id}
      aria-pressed={on}
      className="cursor-pointer outline-none"
      onClick={() => ctx.onPick(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          ctx.onPick(id);
        }
      }}
    >
      {children}
    </g>
  );
}

function Caption({ x, y, id, ctx, text }: { x: number; y: number; id: string; ctx: Ctx; text?: string }) {
  const on = ctx.selected === id;
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={13} fontWeight={on ? 700 : 500} fill={on ? 'var(--accent)' : 'var(--fg)'}>
      {text ?? ctx.names[id]}
    </text>
  );
}

/* 기타 형태 */

/** 바디 윗면 가운데를 (0,0) 으로 둔 바디 외곽선. 아래쪽이 엔드핀 쪽이다 */
const BODY: Record<string, string> = {
  strat: 'M -14 0 L -14 18 C -22 4 -34 -8 -38 6 C -42 22 -34 40 -42 58 C -54 84 -46 124 0 128 C 46 124 54 84 42 58 C 34 40 40 26 34 14 C 30 2 22 10 14 18 L 14 0 Z',
  tele: 'M -14 0 L -14 16 C -30 10 -42 20 -42 44 C -44 80 -44 118 0 124 C 44 118 44 80 42 50 C 40 34 30 30 14 30 L 14 0 Z',
  'les-paul': 'M -14 0 L -14 14 C -34 6 -46 24 -42 50 C -40 62 -50 76 -48 94 C -46 118 -24 130 0 130 C 24 130 46 118 46 94 C 46 78 38 70 40 56 C 42 44 32 34 14 36 L 14 0 Z',
  'flying-v': 'M -12 0 L -52 118 L -36 128 L 0 62 L 36 128 L 52 118 L 12 0 Z',
  superstrat: 'M -14 0 L -14 20 C -24 0 -40 -18 -44 -2 C -46 20 -36 40 -44 62 C -54 92 -44 124 0 126 C 44 124 54 90 42 62 C 34 42 44 14 36 4 C 30 -4 22 10 14 22 L 14 0 Z',
  extended: 'M -15 0 L -15 20 C -24 0 -40 -18 -44 -2 C -46 20 -36 40 -44 62 C -54 92 -44 124 0 126 C 44 124 54 90 42 62 C 34 42 44 14 36 4 C 30 -4 23 10 15 22 L 15 0 Z',
};

/** 픽업 종류와 바디 윗면에서의 높이. s 싱글코일, h 험버커 */
const PICKUPS: Record<string, [kind: 's' | 'h', y: number][]> = {
  strat: [['s', 40], ['s', 58], ['s', 78]],
  tele: [['s', 40], ['s', 84]],
  'les-paul': [['h', 46], ['h', 80]],
  'flying-v': [['h', 30], ['h', 56]],
  superstrat: [['s', 40], ['s', 60], ['h', 82]],
  extended: [['h', 46], ['h', 82]],
};

/** 헤드 모양. 줄감개를 한쪽에 몰아 단 헤드와 양쪽에 나눠 단 헤드를 구분한다 */
const ONE_SIDE = new Set(['strat', 'tele', 'superstrat', 'extended']);

function GuitarShape({ id, cx, ctx }: { id: string; cx: number; ctx: Ctx }) {
  const top = 136;
  const neckW = id === 'extended' ? 16 : 13;
  const tuners = id === 'extended' ? 7 : 6;
  const stroke = ctx.stroke(id);
  const sw = ctx.width(id);
  const pegs = ONE_SIDE.has(id)
    ? Array.from({ length: tuners }, (_, i) => [cx - neckW / 2 - 5, 18 + i * 6] as const)
    : Array.from({ length: tuners }, (_, i) => [i < tuners / 2 ? cx - neckW / 2 - 5 : cx + neckW / 2 + 5, 22 + (i % (tuners / 2)) * 8] as const);
  return (
    <Pick id={id} ctx={ctx}>
      <rect x={cx - 56} y={4} width={112} height={274} fill="transparent" />
      {/* 헤드 */}
      {ONE_SIDE.has(id) ? (
        <path d={`M ${cx - neckW / 2} 54 L ${cx - neckW / 2} 14 Q ${cx - neckW / 2} 8 ${cx} 10 L ${cx + neckW / 2 + 4} 14 L ${cx + neckW / 2} 54 Z`} fill={ctx.fill(id)} stroke={stroke} strokeWidth={sw} />
      ) : (
        <path d={`M ${cx - neckW / 2} 54 L ${cx - neckW / 2 - 3} 16 L ${cx} 10 L ${cx + neckW / 2 + 3} 16 L ${cx + neckW / 2} 54 Z`} fill={ctx.fill(id)} stroke={stroke} strokeWidth={sw} />
      )}
      {pegs.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.6} fill={stroke} />
      ))}
      {/* 넥 */}
      <rect x={cx - neckW / 2} y={54} width={neckW} height={top - 54 + 4} fill={ctx.fill(id)} stroke={stroke} strokeWidth={sw} />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={cx - neckW / 2} x2={cx + neckW / 2} y1={58 + i * 10} y2={58 + i * 10} stroke="var(--border-strong)" strokeWidth={1} />
      ))}
      {/* 바디 */}
      <path d={BODY[id]} transform={`translate(${cx} ${top})`} fill={ctx.fill(id)} stroke={stroke} strokeWidth={sw} />
      {PICKUPS[id].map(([k, y], i) =>
        k === 's' ? (
          <rect key={i} x={cx - 13} y={top + y - 3} width={26} height={6} rx={3} fill="var(--fg-muted)" />
        ) : (
          <rect key={i} x={cx - 14} y={top + y - 6} width={28} height={12} rx={2} fill="var(--fg-muted)" />
        ),
      )}
      {/* 브리지 */}
      <rect x={cx - 12} y={top + (id === 'flying-v' ? 74 : 96)} width={24} height={6} fill="var(--fg-faint)" />
    </Pick>
  );
}

function Guitars(ctx: Ctx) {
  const ids = ['strat', 'tele', 'les-paul', 'flying-v', 'superstrat', 'extended'];
  return (
    <svg viewBox="0 0 720 300" className="w-full" role="group" aria-label="기타 형태 그림. 기타를 누르면 아래 설명이 강조됩니다">
      {ids.map((id, i) => (
        <g key={id}>
          <GuitarShape id={id} cx={60 + i * 120} ctx={ctx} />
          <Caption x={60 + i * 120} y={294} id={id} ctx={ctx} text={SHORT[id]} />
        </g>
      ))}
    </svg>
  );
}

const SHORT: Record<string, string> = {
  strat: '스트라토캐스터',
  tele: '텔레캐스터',
  'les-paul': '레스폴',
  'flying-v': '플라잉 V',
  superstrat: '슈퍼스트랫',
  extended: '7현',
  single: '싱글코일',
  humbucker: '험버커',
  p90: 'P-90',
  'active-passive': '액티브 픽업과 전지',
  position: '넥 픽업과 브리지 픽업',
  fixed: '고정 브리지',
  tremolo: '트레몰로 브리지',
  'floyd-rose': '플로이드 로즈',
  locking: '로킹 너트',
  channels: '채널 스위치',
  tube: '진공관 앰프 헤드',
  solid: '솔리드 스테이트 콤보',
  modeling: '모델링 장비',
};

/* 픽업 */

function Poles({ x, y, n = 6, gap = 9, r = 2.6 }: { x: number; y: number; n?: number; gap?: number; r?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={x + i * gap} cy={y} r={r} fill="var(--fg-muted)" />
      ))}
    </>
  );
}

function Pickups(ctx: Ctx) {
  const box = (id: string) => ({ fill: ctx.fill(id), stroke: ctx.stroke(id), strokeWidth: ctx.width(id) });
  return (
    <svg viewBox="0 0 720 260" className="w-full" role="group" aria-label="픽업 그림. 부분을 누르면 아래 설명이 강조됩니다">
      {/* 싱글코일 */}
      <Pick id="single" ctx={ctx}>
        <rect x={20} y={70} width={110} height={90} fill="transparent" />
        <rect x={35} y={100} width={80} height={22} rx={11} {...box('single')} />
        <Poles x={52} y={111} gap={9.2} />
        <Caption x={75} y={150} id="single" ctx={ctx} text={SHORT.single} />
      </Pick>
      {/* 험버커 */}
      <Pick id="humbucker" ctx={ctx}>
        <rect x={140} y={70} width={120} height={90} fill="transparent" />
        <rect x={150} y={92} width={96} height={40} rx={3} {...box('humbucker')} />
        <Poles x={172} y={104} gap={10} />
        <Poles x={172} y={120} gap={10} />
        <Caption x={198} y={150} id="humbucker" ctx={ctx} text="험버커, 코일 둘" />
      </Pick>
      {/* P-90 */}
      <Pick id="p90" ctx={ctx}>
        <rect x={270} y={70} width={110} height={90} fill="transparent" />
        <rect x={282} y={94} width={86} height={34} rx={4} {...box('p90')} />
        <Poles x={302} y={111} gap={9.4} />
        <Caption x={325} y={150} id="p90" ctx={ctx} text={SHORT.p90} />
      </Pick>
      {/* 넥, 브리지 위치 */}
      <Pick id="position" ctx={ctx}>
        <rect x={400} y={10} width={200} height={240} fill="transparent" />
        <path d="M 420 70 C 420 30 470 20 500 44 C 530 20 590 30 590 80 C 590 120 570 140 590 180 C 600 220 560 246 505 246 C 450 246 410 220 420 180 C 430 140 420 120 420 70 Z" {...box('position')} />
        <rect x={496} y={4} width={18} height={80} fill="var(--bg-subtle)" stroke={ctx.stroke('position')} strokeWidth={ctx.width('position')} />
        <rect x={483} y={104} width={44} height={18} rx={2} fill="var(--fg-muted)" />
        <rect x={483} y={170} width={44} height={18} rx={2} fill="var(--fg-muted)" />
        <rect x={485} y={204} width={40} height={8} fill="var(--fg-faint)" />
        <text x={540} y={117} fontSize={12} fill="var(--fg)">넥 픽업</text>
        <text x={540} y={183} fontSize={12} fill="var(--fg)">브리지 픽업</text>
        <text x={446} y={210} fontSize={11} fill="var(--fg-muted)">브리지</text>
      </Pick>
      {/* 액티브 */}
      <Pick id="active-passive" ctx={ctx}>
        <rect x={612} y={70} width={100} height={110} fill="transparent" />
        <rect x={638} y={84} width={44} height={66} rx={4} {...box('active-passive')} />
        <rect x={648} y={78} width={10} height={7} fill={ctx.stroke('active-passive')} />
        <rect x={663} y={78} width={10} height={7} fill={ctx.stroke('active-passive')} />
        <text x={660} y={122} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--fg)">9V</text>
        <Caption x={660} y={172} id="active-passive" ctx={ctx} text="액티브용 전지" />
      </Pick>
    </svg>
  );
}

/* 브리지 */

function Saddles({ x, y, w = 10, gap = 13 }: { x: number; y: number; w?: number; gap?: number }) {
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={x + i * gap} y={y} width={w} height={16} rx={2} fill="var(--fg-muted)" />
      ))}
    </>
  );
}

function Strings({ x1, x2, y, gap = 13 }: { x1: number; x2: number; y: number; gap?: number }) {
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1={x1 + i * gap} x2={x2 + i * gap} y1={y} y2={y + 60} stroke="var(--fg-faint)" strokeWidth={1} />
      ))}
    </>
  );
}

function Bridges(ctx: Ctx) {
  const box = (id: string) => ({ fill: ctx.fill(id), stroke: ctx.stroke(id), strokeWidth: ctx.width(id) });
  return (
    <svg viewBox="0 0 720 240" className="w-full" role="group" aria-label="브리지 그림. 부분을 누르면 아래 설명이 강조됩니다">
      {/* 고정 브리지 */}
      <Pick id="fixed" ctx={ctx}>
        <rect x={10} y={10} width={160} height={220} fill="transparent" />
        <Strings x1={47} x2={47} y={30} />
        <rect x={34} y={90} width={100} height={70} rx={4} {...box('fixed')} />
        <Saddles x={44} y={100} />
        {Array.from({ length: 6 }, (_, i) => (
          <circle key={i} cx={49 + i * 13} cy={144} r={3} fill="var(--bg)" stroke="var(--fg-muted)" />
        ))}
        <Caption x={84} y={200} id="fixed" ctx={ctx} text={SHORT.fixed} />
      </Pick>
      {/* 트레몰로 */}
      <Pick id="tremolo" ctx={ctx}>
        <rect x={180} y={10} width={180} height={220} fill="transparent" />
        <Strings x1={227} x2={227} y={30} />
        <rect x={214} y={90} width={100} height={60} rx={4} {...box('tremolo')} />
        <Saddles x={224} y={100} />
        <path d="M 314 132 C 330 132 336 140 340 160 L 352 196" fill="none" stroke={ctx.stroke('tremolo')} strokeWidth={4} strokeLinecap="round" />
        <text x={346} y={124} fontSize={11} fill="var(--fg-muted)">암</text>
        <Caption x={264} y={216} id="tremolo" ctx={ctx} text={SHORT.tremolo} />
      </Pick>
      {/* 플로이드 로즈 */}
      <Pick id="floyd-rose" ctx={ctx}>
        <rect x={370} y={10} width={180} height={220} fill="transparent" />
        <Strings x1={417} x2={417} y={30} />
        <rect x={400} y={88} width={110} height={70} rx={4} {...box('floyd-rose')} />
        <Saddles x={412} y={96} />
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={414 + i * 13} y={124} width={6} height={8} fill="var(--fg)" />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <circle key={i} cx={417 + i * 13} cy={148} r={4} fill="var(--bg)" stroke="var(--fg-muted)" />
        ))}
        <path d="M 510 140 C 526 140 532 148 536 168 L 546 200" fill="none" stroke={ctx.stroke('floyd-rose')} strokeWidth={4} strokeLinecap="round" />
        <text x={520} y={124} fontSize={11} fill="var(--fg-muted)">미세 조율 나사</text>
        <Caption x={455} y={216} id="floyd-rose" ctx={ctx} text={SHORT['floyd-rose']} />
      </Pick>
      {/* 로킹 너트 */}
      <Pick id="locking" ctx={ctx}>
        <rect x={560} y={10} width={160} height={220} fill="transparent" />
        <rect x={586} y={40} width={110} height={24} rx={3} {...box('locking')} />
        {[598, 630, 662].map((x) => (
          <g key={x}>
            <rect x={x} y={68} width={22} height={18} rx={2} fill="var(--fg-muted)" />
            <circle cx={x + 11} cy={77} r={4} fill="var(--bg)" />
          </g>
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={598 + i * 17} x2={598 + i * 17} y1={20} y2={160} stroke="var(--fg-faint)" strokeWidth={1} />
        ))}
        <text x={641} y={178} textAnchor="middle" fontSize={11} fill="var(--fg-muted)">줄 고정 나사</text>
        <Caption x={641} y={200} id="locking" ctx={ctx} text={SHORT.locking} />
      </Pick>
    </svg>
  );
}

/* 앰프 */

function Knobs({ x, y, labels, gap = 34 }: { x: number; y: number; labels: string[]; gap?: number }) {
  return (
    <>
      {labels.map((l, i) => (
        <g key={l}>
          <circle cx={x + i * gap} cy={y} r={8} fill="var(--bg)" stroke="var(--fg-muted)" strokeWidth={1.5} />
          <line x1={x + i * gap} x2={x + i * gap + 4} y1={y} y2={y - 6} stroke="var(--fg)" strokeWidth={1.5} />
          <text x={x + i * gap} y={y + 20} textAnchor="middle" fontSize={9} fill="var(--fg-muted)">
            {l}
          </text>
        </g>
      ))}
    </>
  );
}

function Grille({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="var(--bg)" stroke="var(--border-strong)" />
      {Array.from({ length: Math.floor(h / 8) }, (_, i) => (
        <line key={i} x1={x + 4} x2={x + w - 4} y1={y + 6 + i * 8} y2={y + 6 + i * 8} stroke="var(--border)" />
      ))}
    </>
  );
}

function Amps(ctx: Ctx) {
  const box = (id: string) => ({ fill: ctx.fill(id), stroke: ctx.stroke(id), strokeWidth: ctx.width(id) });
  return (
    <svg viewBox="0 0 720 300" className="w-full" role="group" aria-label="앰프 그림. 부분을 누르면 아래 설명이 강조됩니다">
      {/* 진공관 헤드와 캐비닛 */}
      <Pick id="tube" ctx={ctx}>
        <rect x={10} y={10} width={250} height={280} fill="transparent" />
        <rect x={20} y={30} width={230} height={86} rx={4} {...box('tube')} />
        {[44, 66, 88, 110].map((x) => (
          <g key={x}>
            <rect x={x} y={40} width={14} height={26} rx={7} fill="var(--bg)" stroke="var(--fg-muted)" />
            <line x1={x + 7} x2={x + 7} y1={46} y2={62} stroke="var(--playing)" strokeWidth={2} />
          </g>
        ))}
        <text x={140} y={58} fontSize={10} fill="var(--fg-muted)">진공관</text>
        <Knobs x={46} y={88} labels={['게인', '베이스', '미들', '트레블', '볼륨']} gap={40} />
        <rect x={20} y={120} width={230} height={150} rx={4} fill="var(--bg-subtle)" stroke="var(--fg-muted)" strokeWidth={1.5} />
        <Grille x={30} y={128} w={210} h={134} />
        <text x={135} y={286} textAnchor="middle" fontSize={11} fill="var(--fg-muted)">앰프 헤드와 스피커 캐비닛</text>
      </Pick>
      {/* 채널 스위치 */}
      <Pick id="channels" ctx={ctx}>
        <rect x={130} y={2} width={130} height={24} fill="transparent" />
        <rect x={136} y={6} width={120} height={18} rx={9} {...box('channels')} />
        <text x={196} y={19} textAnchor="middle" fontSize={10} fontWeight={600} fill="var(--fg)">
          클린 크런치 하이게인
        </text>
      </Pick>
      {/* 솔리드 스테이트 콤보 */}
      <Pick id="solid" ctx={ctx}>
        <rect x={290} y={60} width={200} height={230} fill="transparent" />
        <rect x={300} y={80} width={180} height={190} rx={6} {...box('solid')} />
        <rect x={300} y={80} width={180} height={44} rx={6} fill="var(--bg)" stroke={ctx.stroke('solid')} strokeWidth={ctx.width('solid')} />
        <Knobs x={322} y={96} labels={['게인', '베이스', '미들', '트레블', '볼륨']} gap={34} />
        <Grille x={312} y={134} w={156} h={126} />
        <text x={390} y={286} textAnchor="middle" fontSize={11} fill="var(--fg-muted)">콤보 앰프</text>
      </Pick>
      {/* 모델링 장비 */}
      <Pick id="modeling" ctx={ctx}>
        <rect x={510} y={100} width={210} height={190} fill="transparent" />
        <rect x={520} y={150} width={190} height={96} rx={8} {...box('modeling')} />
        <rect x={580} y={160} width={70} height={36} rx={2} fill="var(--bg)" stroke="var(--fg-muted)" />
        <text x={615} y={182} textAnchor="middle" fontSize={10} fill="var(--fg-muted)">화면</text>
        {[540, 580, 620, 660].map((x) => (
          <circle key={x} cx={x + 10} cy={226} r={7} fill="var(--bg)" stroke="var(--fg-muted)" />
        ))}
        <text x={615} y={274} textAnchor="middle" fontSize={11} fill="var(--fg-muted)">모델링 장비</text>
      </Pick>
    </svg>
  );
}

/* 이펙트 */

const PEDALS: [id: string, x: number, y: number][] = [
  ['compressor', 150, 40],
  ['overdrive', 250, 40],
  ['distortion', 350, 40],
  ['fuzz', 450, 40],
  ['noise-gate', 150, 160],
  ['eq', 250, 160],
  ['chorus', 350, 160],
  ['delay', 450, 160],
  ['reverb', 550, 160],
];

function Effects(ctx: Ctx) {
  return (
    <svg viewBox="0 0 720 290" className="w-full" role="group" aria-label="이펙트 페달 그림. 페달을 누르면 아래 설명이 강조됩니다">
      {/* 기타와 앰프 */}
      <rect x={10} y={110} width={70} height={60} rx={6} fill="var(--bg-subtle)" stroke="var(--fg-muted)" />
      <text x={45} y={145} textAnchor="middle" fontSize={12} fill="var(--fg)">기타</text>
      <rect x={640} y={50} width={70} height={80} rx={6} fill="var(--bg-subtle)" stroke="var(--fg-muted)" />
      <text x={675} y={95} textAnchor="middle" fontSize={12} fill="var(--fg)">앰프</text>
      <path d="M 80 140 C 110 140 110 70 140 70" fill="none" stroke="var(--fg-faint)" strokeWidth={2} />
      <path d="M 640 90 C 620 90 640 20 600 20 L 140 20" fill="none" stroke="var(--fg-faint)" strokeWidth={2} strokeDasharray="4 4" />
            {PEDALS.map(([id, x, y]) => (
        <Pick key={id} id={id} ctx={ctx}>
          <rect x={x} y={y} width={84} height={108} rx={6} fill={ctx.fill(id)} stroke={ctx.stroke(id)} strokeWidth={ctx.width(id)} />
          <circle cx={x + 24} cy={y + 22} r={7} fill="var(--bg)" stroke="var(--fg-muted)" />
          <circle cx={x + 60} cy={y + 22} r={7} fill="var(--bg)" stroke="var(--fg-muted)" />
          <circle cx={x + 42} cy={y + 84} r={9} fill="var(--fg-faint)" />
          <text x={x + 42} y={y + 56} textAnchor="middle" fontSize={12} fontWeight={ctx.selected === id ? 700 : 500} fill={ctx.selected === id ? 'var(--accent)' : 'var(--fg)'}>
            {ctx.names[id]}
          </text>
        </Pick>
      ))}
      {/* 와우 페달 */}
      <Pick id="wah" ctx={ctx}>
        <path d="M 560 54 L 626 54 L 620 148 L 566 148 Z" fill={ctx.fill('wah')} stroke={ctx.stroke('wah')} strokeWidth={ctx.width('wah')} />
        <rect x={570} y={64} width={46} height={70} rx={4} fill="var(--bg)" stroke="var(--border-strong)" />
        <text x={593} y={104} textAnchor="middle" fontSize={12} fontWeight={ctx.selected === 'wah' ? 700 : 500} fill={ctx.selected === 'wah' ? 'var(--accent)' : 'var(--fg)'}>
          {ctx.names.wah}
        </text>
      </Pick>
    </svg>
  );
}

/* 픽업 구성 */

function Configs(ctx: Ctx) {
  const rows: [label: string, kinds: ('s' | 'h')[]][] = [
    ['HH', ['h', 'h']],
    ['HSS', ['h', 's', 's']],
    ['SSS', ['s', 's', 's']],
  ];
  return (
    <svg viewBox="0 0 720 170" className="w-full" role="group" aria-label="픽업 구성 그림">
      <Pick id="config" ctx={ctx}>
        <rect x={0} y={0} width={720} height={170} fill="transparent" />
        {rows.map(([label, kinds], r) => {
          const cx = 90 + r * 230;
          return (
            <g key={label}>
              <path d={BODY.superstrat} transform={`translate(${cx} 14)`} fill={ctx.fill('config')} stroke={ctx.stroke('config')} strokeWidth={ctx.width('config')} />
              {kinds.map((k, i) => {
                const y = 14 + (kinds.length === 2 ? [86, 46][i] : [86, 64, 44][i]);
                return k === 's' ? (
                  <rect key={i} x={cx - 13} y={y - 3} width={26} height={6} rx={3} fill="var(--fg-muted)" />
                ) : (
                  <rect key={i} x={cx - 14} y={y - 6} width={28} height={12} rx={2} fill="var(--fg-muted)" />
                );
              })}
              <text x={cx + 64} y={70} fontSize={18} fontWeight={700} fill="var(--fg)">
                {label}
              </text>
              <text x={cx + 64} y={88} fontSize={10} fill="var(--fg-muted)">
                브리지 쪽부터
              </text>
            </g>
          );
        })}
      </Pick>
    </svg>
  );
}

const ARTS: Record<string, (ctx: Ctx) => ReactNode> = {
  guitars: Guitars,
  pickups: Pickups,
  bridges: Bridges,
  amps: Amps,
  effects: Effects,
  concepts: Configs,
};

export const GEAR_ART_GROUPS = Object.keys(ARTS);

/** 그림 아래에 붙는 설명 */
export const GEAR_ART_NOTE: Record<string, string> = {
  guitars: '형태를 구분할 수 있을 만큼만 단순하게 그린 그림이며 특정 제품을 본뜨지 않았습니다. 실제 모델은 픽업 수와 모양, 헤드 모양이 제품마다 다릅니다.',
  pickups: '픽업 위의 점은 줄 아래에 놓이는 자석 기둥입니다. 험버커는 코일 두 개를 나란히 붙인 모양이라 점이 두 줄입니다. 액티브 픽업은 기타 안에 넣은 전지로 회로를 움직입니다.',
  bridges: '브리지는 줄의 끝을 잡아 주는 부품이고, 트레몰로 계열은 암을 눌러 음높이를 흔듭니다. 플로이드 로즈는 줄을 나사로 잠그기 때문에 브리지 쪽 미세 조율 나사로 튜닝을 맞춥니다.',
  amps: '앰프 헤드는 소리를 키우는 부분만 들어 있어 스피커 캐비닛과 케이블로 잇습니다. 콤보 앰프는 앰프와 스피커가 한 상자에 들어 있습니다. 노브의 이름과 수는 제품마다 다릅니다.',
  effects: '기타에서 나온 신호가 케이블을 따라 페달을 지나 앰프로 갑니다. 페달의 아래쪽 둥근 버튼은 발로 밟아 켜고 끄는 스위치이고 위쪽 노브는 세기와 소리를 바꿉니다. 배치와 연결 순서는 연주자마다 다릅니다.',
  concepts: '픽업 구성을 나타내는 글자는 브리지 쪽부터 적습니다. H는 험버커, S는 싱글코일입니다.',
};

export function GearArt(props: Props) {
  const draw = ARTS[props.group];
  if (!draw) return null;
  const ctx: Ctx = {
    ...props,
    stroke: (id) => (props.selected === id ? 'var(--accent)' : 'var(--fg-muted)'),
    fill: (id) => (props.selected === id ? 'var(--accent-soft)' : 'var(--bg-subtle)'),
    width: (id) => (props.selected === id ? 2.5 : 1.5),
  };
  return <>{draw(ctx)}</>;
}
