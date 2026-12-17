import { Link, useLocation } from 'react-router-dom';
import { PLANNED_INFO } from '@/app/nav';
import { PageHeader, Planned } from '@/components/ui';

export default function PlannedPage() {
  const { pathname } = useLocation();
  const info = PLANNED_INFO[pathname];
  return (
    <div>
      <PageHeader title={info?.title ?? '개발 예정'} desc="아직 구현되지 않은 기능입니다. 계획된 내용은 아래와 같습니다." />
      <Planned title={info?.title ?? '이 기능'} phase={info?.phase} items={info?.items} />
      <p className="faint mt-4 text-sm">
        전체 진행 상황은 <a className="link" href="https://github.com/pauly-archive/music-lab/blob/main/docs/ROADMAP.md">ROADMAP.md</a> 에서 볼 수 있습니다.{' '}
        <Link className="link" to="/">홈으로</Link>
      </p>
    </div>
  );
}
