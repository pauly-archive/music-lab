import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui';

export default function NotFoundPage() {
  return (
    <div>
      <PageHeader title="페이지를 찾을 수 없습니다" desc="주소가 바뀌었거나 없는 페이지입니다." />
      <Link className="link" to="/">홈으로</Link>
    </div>
  );
}
