import { Link } from 'react-router-dom';
import { KV, More, Note, PageHeader, Section, TextLink } from '@/components/ui';
import {
  BAND_ARTIST, BAND_ARTIST_SOURCE, BAND_LICENSE, BAND_LICENSE_URL, BAND_RECORDINGS, BAND_REMIX_SOURCE,
  type BandRecording,
} from '@/content/songs/bandRecordings';
import { recordingTimeLabel } from './RecordingPlayer';
import { BandStemMixer } from './BandStemMixer';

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
      <Note>드럼, 기타, 베이스, 건반, 보컬을 각각 듣거나 원하는 파트를 함께 재생합니다. 밴드가 공개한 악기별 녹음 자료를 사용합니다.</Note>
    </Section>
  );
}

export function BandSongDetail({ song }: { song: BandRecording }) {
  return (
    <div>
      <p className="mb-3 text-sm"><TextLink to="/library/songs">곡 목록으로</TextLink></p>
      <PageHeader title={song.title} desc={BAND_ARTIST} />
      <Section title="전체 듣기">
        <BandStemMixer key={song.id} song={song} />
      </Section>
      <Section title="곡 정보">
        <KV rows={[
          ['아티스트', BAND_ARTIST],
          ['장르', song.genre],
          ['앨범', `${song.album} (${song.albumYear}년)`],
          ['템포', `${song.bpm} BPM`],
          ['음원', '밴드 공식 악기별 녹음 6파트'],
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
        <p>원곡 녹음의 저작권은 {BAND_ARTIST}에 있습니다. CC BY-SA 4.0으로 공개된 blocSonic 리믹스 키트의 WAV 녹음을 모노 MP3로 변환했습니다. 연주 내용과 시간축은 바꾸지 않았으며, 선택한 파트는 브라우저에서 합칩니다. 발매 음원의 마스터링과 다르게 들릴 수 있습니다. 변환된 녹음에도 CC BY-SA 4.0을 적용합니다.</p>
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
