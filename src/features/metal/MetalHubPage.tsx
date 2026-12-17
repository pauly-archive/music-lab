import { Link } from 'react-router-dom';
import { More, PageHeader } from '@/components/ui';
import { NAV } from '@/app/nav';

const DESC: Record<string, string> = {
  '/metal/genres': '하드 록부터 메탈코어까지 장르의 정의, 특징, 연주 기법, 영향 관계',
  '/metal/artists': '밴드, 솔로 기타리스트, 인디 밴드의 확인된 정보와 공식 링크',
  '/metal/guitar': '기타 구조, 줄과 프렛, 타브 읽기, 튜닝, 피아노와 연동되는 지판',
  '/metal/techniques': '피킹, 팜 뮤트부터 스윕, 태핑까지 직접 만든 연습 타브와 함께',
  '/metal/gear': '기타 형태, 픽업, 브리지, 앰프, 이펙트, 셋업 용어',
  '/metal/riff-lab': '파워코드와 리듬 패턴으로 리프를 만들고 타브와 드럼으로 재생',
  '/metal/ensemble': '밴드 안에서 악기별 역할, 코드 차트로 합주하기, 즉흥 연주',
  '/metal/history': '블루스에서 현대 메탈까지 시기별 흐름',
  '/metal/harmony': '파워코드, 트라이톤, 프리지안 도미넌트 등 메탈에서 자주 쓰는 화성',
};

export default function MetalHubPage() {
  const group = NAV.find((g) => g.id === 'metal');
  return (
    <div>
      <PageHeader title="Metal & Guitar" desc="메탈과 록 기타를 화성학 도구와 연결해 공부하는 공간입니다." />
      <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {group?.items.map((it) => (
          <li key={it.path} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3">
            <Link to={it.path} className="link w-36 shrink-0 font-medium">
              {it.label}
            </Link>
            <span className="muted text-sm">{DESC[it.path]}</span>
          </li>
        ))}
      </ul>
      <More summary="이 섹션에 대해">
        <p>
          메탈, 기타, 장비에 대한 개인적인 관심에서 시작한 확장 영역입니다. 피아노 중심의 화성학 도구와 같은 이론 엔진을 쓰기 때문에, 지판에서 고른 음과
          코드는 피아노, 코드 탐색기, 음계 탐색기에서 같은 이름과 구조로 나타납니다.
        </p>
        <p className="mt-2">
          아티스트와 장르의 사실 정보는 출처를 확인한 것만 적었고 각 항목에 출처를 표시했습니다. 실제 곡의 음원, 악보, 타브, 가사는 싣지 않습니다. 모든
          연습 타브와 리프 예시는 이 사이트에서 직접 만든 것이며, 소리는 Web Audio로 합성한 학습용 음원입니다.
        </p>
      </More>
    </div>
  );
}
