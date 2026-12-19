import { Link } from 'react-router-dom';
import { RecordingPlayer, recordingTimeLabel } from './RecordingPlayer';
import { KV, More, Note, PageHeader, Section, TextLink } from '@/components/ui';
import {
  CLASSICAL_COLLECTION, CLASSICAL_COMPOSER, CLASSICAL_LICENSE, CLASSICAL_LICENSE_URL,
  CLASSICAL_PERFORMER, CLASSICAL_PIECES, CLASSICAL_SCORE_SOURCE, CLASSICAL_SCORE_URL,
  type ClassicalPiece,
} from '@/content/songs/classical';

export function ClassicalSongList() {
  return (
    <Section id="classical" title="클래식 원곡 연주">
      <p className="text-sm">{CLASSICAL_COMPOSER}, {CLASSICAL_COLLECTION}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="table-ml text-sm">
          <thead>
            <tr><th>곡</th><th>키</th><th>연주 시간</th><th>살펴볼 이론</th></tr>
          </thead>
          <tbody>
            {CLASSICAL_PIECES.map((piece) => (
              <tr key={piece.id}>
                <td className="whitespace-nowrap"><Link className="link font-medium" to={`/library/songs/${piece.id}`}>{piece.title}</Link></td>
                <td className="whitespace-nowrap">{piece.key}</td>
                <td>{recordingTimeLabel(piece.duration)}</td>
                <td className="muted">{piece.points.map((point) => point.title).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Note>저작권이 만료된 클래식 작품을 실제 피아니스트가 연주한 CC0 공개 녹음으로 듣습니다. 새로 만든 가이드 멜로디가 아닙니다.</Note>
    </Section>
  );
}

export function ClassicalSongDetail({ piece }: { piece: ClassicalPiece }) {
  return (
    <div>
      <p className="mb-3 text-sm"><TextLink to="/library/songs">곡 목록으로</TextLink></p>
      <PageHeader title={piece.title} desc={`${CLASSICAL_COMPOSER}, ${CLASSICAL_COLLECTION}`} />
      <Section title="전체 듣기">
        <RecordingPlayer
          audioUrl={piece.audioUrl}
          recordingSource={piece.recordingSource}
          durationSeconds={piece.duration}
          label="원곡 악보에 따른 실제 피아노 연주"
          credit={`연주: ${CLASSICAL_PERFORMER}, 2015년 공개 녹음`}
        />
      </Section>
      <Section title="곡 정보">
        <KV rows={[
          ['작곡가', CLASSICAL_COMPOSER],
          ['곡집', CLASSICAL_COLLECTION],
          ['형식', piece.form],
          ['조성', piece.key],
          ['박자', piece.meter],
          ['연주', CLASSICAL_PERFORMER],
          ['녹음 라이선스', <TextLink key="license" to={CLASSICAL_LICENSE_URL}>{CLASSICAL_LICENSE}</TextLink>],
        ]} />
      </Section>
      <Section title="악보">
        <p className="text-sm">전주곡과 푸가의 전체 피아노 악보를 확인할 수 있습니다.</p>
        <p className="mt-2"><TextLink to={CLASSICAL_SCORE_URL}>전체 악보 보기 (PDF)</TextLink></p>
      </Section>
      <Section title="학습 포인트">
        <div className="space-y-3">
          {piece.points.map((point) => (
            <More key={point.title} summary={point.title}><p>{point.body}</p></More>
          ))}
        </div>
      </Section>
      <More summary="출처와 저작권">
        <p>작곡의 저작권이 만료되었으며, 이 사이트에서 재생하는 연주 녹음과 연결한 악보는 CC0로 공개되었습니다. 원곡의 실제 피아노 연주이며 자체 합성 반주나 가이드 선율이 아닙니다.</p>
        <ul className="mt-2 list-disc pl-5">
          <li><TextLink to={piece.recordingSource}>연주 녹음과 라이선스 원본</TextLink></li>
          <li><TextLink to={CLASSICAL_SCORE_SOURCE}>악보와 라이선스 원본</TextLink></li>
          <li><TextLink to={CLASSICAL_LICENSE_URL}>CC0 1.0</TextLink></li>
        </ul>
      </More>
    </div>
  );
}
