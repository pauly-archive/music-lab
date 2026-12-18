import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui';
import { NAV } from '@/app/nav';

/** 예전 주소 /metal 로 들어온 사람을 위한 악기 목록 */
const DESC: Record<string, string> = {
  '/explore/piano': '건반을 누르며 음이름과 코드를 확인합니다.',
  '/metal/guitar': '기타 구조, 줄과 프렛, 타브 읽기, 튜닝을 익힙니다.',
  '/metal/techniques': '피킹과 팜 뮤트부터 스윕과 태핑까지 연습 타브로 익힙니다.',
  '/metal/gear': '기타 형태, 픽업, 브리지, 앰프, 이펙트를 그림으로 봅니다.',
  '/metal/bass': '베이스의 역할과 기본 라인을 듣고 따라 칩니다.',
  '/metal/drums': '드럼 세트의 부품과 기본 리듬, 루디먼트를 익힙니다.',
};

export default function MetalHubPage() {
  const group = NAV.find((g) => g.id === 'instruments');
  return (
    <div>
      <PageHeader title="악기" desc={group?.desc} />
      <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {group?.items.map((it) => (
          <li key={it.path} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3">
            <Link to={it.path} className="link w-32 shrink-0 font-medium">
              {it.label}
            </Link>
            <span className="muted text-sm">{DESC[it.path]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
