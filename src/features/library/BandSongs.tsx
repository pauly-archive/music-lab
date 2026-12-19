import { Link } from 'react-router-dom';
import { KV, More, Note, PageHeader, Section, TextLink } from '@/components/ui';
import {
  BAND_ARTIST, BAND_ARTIST_SOURCE, BAND_LICENSE, BAND_LICENSE_URL, BAND_RECORDINGS, BAND_REMIX_SOURCE,
  type BandRecording,
} from '@/content/songs/bandRecordings';
import { RecordingPlayer, recordingTimeLabel } from './RecordingPlayer';

export function BandSongList() {
  return (
    <Section id="band-recordings" title="밴드 원곡 듣기">
      <p className="text-sm">{BAND_ARTIST}, 인디 록 밴드</p>
      <div className="mt-3 overflow-x-auto">
        <table className="table-ml text-sm">
          <thead><tr><th>곡</th><th>장르</th><th>재생 시간</th><th>학습 포인트</th></tr></thead>
          <tbody>
            {BAND_RECORDINGS.map((song) => (
              <tr key={song.id}>
                <td className="whitespace-nowrap"><Link className="link font-medium" to={`/library/songs/${song.id}`}>{song.title}</Link></td>
                <td className="muted">{song.genre}</td>
                <td>{recordingTimeLabel(song.duration)}</td>
                <td className="muted">{song.points.map((point) => point.title).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Note>밴드가 직접 공개한 원곡 녹음을 재생합니다. 보컬, 기타, 베이스, 드럼이 포함되며 새로 만든 반주가 아닙니다.</Note>
    </Section>
  );
}

export function BandSongDetail({ song }: { song: BandRecording }) {
  return (
    <div>
      <p className="mb-3 text-sm"><TextLink to="/library/songs">곡 목록으로</TextLink></p>
      <PageHeader title={song.title} desc={BAND_ARTIST} />
      <Section title="전체 듣기">
        <RecordingPlayer
          audioUrl={song.audioUrl}
          recordingSource={song.recordingSource}
          durationSeconds={song.duration}
          label="밴드 원곡, 보컬과 전체 연주"
          credit={`${BAND_ARTIST}, ${song.album}`}
        />
      </Section>
      <Section title="곡 정보">
        <KV rows={[
          ['아티스트', BAND_ARTIST],
          ['장르', song.genre],
          ['앨범', `${song.album} (${song.albumYear}년)`],
          ['음원', '밴드 공식 발매 녹음'],
          ['라이선스', <TextLink key="license" to={BAND_LICENSE_URL}>{BAND_LICENSE}</TextLink>],
        ]} />
      </Section>
      <Section title="합주 학습 포인트">
        {song.points.map((point) => (
          <More key={point.title} summary={point.title}><p>{point.body}</p></More>
        ))}
        <p className="mt-3 text-sm"><TextLink to={BAND_REMIX_SOURCE}>공개된 악기별 녹음 자료 확인</TextLink></p>
      </Section>
      <More summary="출처와 저작권">
        <p>원곡 녹음의 저작권은 {BAND_ARTIST}에 있습니다. CC BY-SA 4.0에 따라 출처를 표시하며 음원은 변경하지 않고 밴드의 공식 사이트에서 재생합니다. 편집한 음원을 배포할 경우 같은 라이선스를 적용해야 합니다.</p>
        <ul className="mt-2 list-disc pl-5">
          <li><TextLink to={song.recordingSource}>공식 원곡 페이지</TextLink></li>
          <li><TextLink to={song.albumSource}>정식 앨범과 라이선스</TextLink></li>
          <li><TextLink to={song.trackSource}>곡 정보와 공개 라이선스</TextLink></li>
          <li><TextLink to={BAND_ARTIST_SOURCE}>밴드 공식 소개</TextLink></li>
          <li><TextLink to={BAND_LICENSE_URL}>{BAND_LICENSE}</TextLink></li>
        </ul>
      </More>
    </div>
  );
}
