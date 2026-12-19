import { Link } from 'react-router-dom';
import { KV, More, Note, PageHeader, Section, TextLink } from '@/components/ui';
import {
  BAND_ARTIST, BAND_ARTIST_SOURCE, BAND_LICENSE, BAND_LICENSE_URL, BAND_RECORDINGS, BAND_REMIX_SOURCE,
  type BandRecording,
} from '@/content/songs/bandRecordings';
import { recordingTimeLabel } from './RecordingPlayer';
import { BandNotePlayer } from './BandNotePlayer';

export function BandSongList() {
  return (
    <Section id="band-recordings" title="밴드 합주로 배우기">
      <p className="text-sm">{BAND_ARTIST}, 인디 록 밴드</p>
      <div className="mt-3 overflow-x-auto">
        <table className="table-ml text-sm">
          <thead><tr><th>곡</th><th>장르</th><th>템포</th><th>재생 시간</th><th>학습 포인트</th></tr></thead>
          <tbody>
            {BAND_RECORDINGS.map((song) => (
              <tr key={song.id}>
                <td className="whitespace-nowrap"><Link className="link font-medium" to={`/library/songs/${song.id}`}>{song.title}</Link></td>
                <td className="muted">{song.genre}</td>
                <td className="whitespace-nowrap">{song.bpm} BPM</td>
                <td>{recordingTimeLabel(song.duration)}</td>
                <td className="muted">{song.points.map((point) => point.title).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Note>드럼, 기타, 베이스, 건반과 선율의 음표를 따로 연주하거나 합칩니다. 공개 연주 자료에서 자동 채보한 학습용 편곡입니다.</Note>
    </Section>
  );
}

export function BandSongDetail({ song }: { song: BandRecording }) {
  return (
    <div>
      <p className="mb-3 text-sm"><TextLink to="/library/songs">곡 목록으로</TextLink></p>
      <PageHeader title={song.title} desc={BAND_ARTIST} />
      <Section title="전체 듣기">
        <BandNotePlayer key={song.id} song={song} />
      </Section>
      <Section title="곡 정보">
        <KV rows={[
          ['아티스트', BAND_ARTIST],
          ['장르', song.genre],
          ['앨범', `${song.album} (${song.albumYear}년)`],
          ['템포', `${song.bpm} BPM`],
          ['연주 방식', '자동 채보한 6파트 음표, 악기 샘플 및 합성음'],
          ['라이선스', <TextLink key="license" to={BAND_LICENSE_URL}>{BAND_LICENSE}</TextLink>],
        ]} />
      </Section>
      <Section title="합주 학습 포인트">
        {song.points.map((point) => (
          <More key={point.title} summary={point.title}><p>{point.body}</p></More>
        ))}
        <p className="mt-3 text-sm"><TextLink to={BAND_REMIX_SOURCE}>자동 채보에 사용한 공개 연주 자료 확인</TextLink></p>
      </Section>
      <More summary="출처와 저작권">
        <p>원곡의 저작권은 {BAND_ARTIST}에 있습니다. CC BY-SA 4.0으로 공개된 blocSonic 리믹스 키트에서 음높이, 음 길이, 강약과 드럼 타격을 자동으로 추정했습니다. 16분음표 단위로 단순화했으며 공식 악보가 아닙니다. 브라우저에서 각각의 음을 연주하며, 원곡 녹음을 전곡 재생하지 않습니다. 채보 데이터에도 CC BY-SA 4.0을 적용합니다.</p>
        <ul className="mt-2 list-disc pl-5">
          <li><TextLink to={song.recordingSource}>공식 발매 음원 참고</TextLink></li>
          <li><TextLink to={song.kitUrl}>악기별 녹음 원본 및 제작자 템포 자료</TextLink></li>
          <li><TextLink to={song.albumSource}>정식 앨범과 라이선스</TextLink></li>
          <li><TextLink to={song.trackSource}>곡 정보와 공개 라이선스</TextLink></li>
          <li><TextLink to={BAND_ARTIST_SOURCE}>밴드 공식 소개</TextLink></li>
          <li><TextLink to={BAND_LICENSE_URL}>{BAND_LICENSE}</TextLink></li>
        </ul>
      </More>
    </div>
  );
}
