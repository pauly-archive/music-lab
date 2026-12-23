import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './Layout';

const HomePage = lazy(() => import('@/features/home/HomePage'));
const PianoPage = lazy(() => import('@/features/piano/PianoPage'));
const IntervalExplorerPage = lazy(() => import('@/features/intervals/IntervalExplorerPage'));
const ScaleExplorerPage = lazy(() => import('@/features/scales/ScaleExplorerPage'));
const ChordExplorerPage = lazy(() => import('@/features/chords/ChordExplorerPage'));
const ChordFinderPage = lazy(() => import('@/features/chords/ChordFinderPage'));
const CircleOfFifthsPage = lazy(() => import('@/features/circle/CircleOfFifthsPage'));
const EarTrainingPage = lazy(() => import('@/features/ear-training/EarTrainingPage'));
const QuizPage = lazy(() => import('@/features/quiz/QuizPage'));
const ProgressionLabPage = lazy(() => import('@/features/progression/ProgressionLabPage'));
const MetronomePage = lazy(() => import('@/features/rhythm/MetronomePage'));
const DictionaryPage = lazy(() => import('@/features/library/DictionaryPage'));
const ChordLibraryPage = lazy(() => import('@/features/library/ChordLibraryPage'));
const ScaleLibraryPage = lazy(() => import('@/features/library/ScaleLibraryPage'));
const SongsPage = lazy(() => import('@/features/library/SongsPage'));
const LearnIndexPage = lazy(() => import('@/features/learning/LearnIndexPage'));
const LessonPage = lazy(() => import('@/features/learning/LessonPage'));
const MyLearningPage = lazy(() => import('@/features/my/MyLearningPage'));
const LoginPage = lazy(() => import('@/features/my/LoginPage'));
const RhythmTrainingPage = lazy(() => import('@/features/rhythm/RhythmTrainingPage'));
const NoteReadingPage = lazy(() => import('@/features/reading/NoteReadingPage'));
const CompositionPage = lazy(() => import('@/features/composition/CompositionPage'));
const NotFoundPage = lazy(() => import('@/features/planned/NotFoundPage'));

const MetalHubPage = lazy(() => import('@/features/metal/MetalHubPage'));
const GenresPage = lazy(() => import('@/features/metal/GenresPage'));
const ArtistsPage = lazy(() => import('@/features/metal/ArtistsPage'));
const GuitarBasicsPage = lazy(() => import('@/features/guitar/GuitarBasicsPage'));
const TechniquesPage = lazy(() => import('@/features/guitar/TechniquesPage'));
const GearPage = lazy(() => import('@/features/guitar/GearPage'));
const BassPage = lazy(() => import('@/features/guitar/BassPage'));
const DrumsPage = lazy(() => import('@/features/guitar/DrumsPage'));
const RiffLabPage = lazy(() => import('@/features/riff-lab/RiffLabPage'));
const EnsemblePage = lazy(() => import('@/features/metal/EnsemblePage'));
const HistoryPage = lazy(() => import('@/features/metal/HistoryPage'));
const MetalHarmonyPage = lazy(() => import('@/features/metal/MetalHarmonyPage'));

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="learn" element={<LearnIndexPage />} />
          <Route path="learn/level/:level" element={<LearnIndexPage />} />
          <Route path="learn/:lessonId" element={<LessonPage />} />
          <Route path="explore/piano" element={<PianoPage />} />
          <Route path="explore/intervals" element={<IntervalExplorerPage />} />
          <Route path="explore/scales" element={<ScaleExplorerPage />} />
          <Route path="explore/chords" element={<ChordExplorerPage />} />
          <Route path="explore/chord-finder" element={<ChordFinderPage />} />
          <Route path="explore/circle-of-fifths" element={<CircleOfFifthsPage />} />
          <Route path="practice/ear-training" element={<EarTrainingPage />} />
          <Route path="practice/quiz" element={<QuizPage />} />
          <Route path="practice/rhythm" element={<RhythmTrainingPage />} />
          <Route path="practice/reading" element={<NoteReadingPage />} />
          <Route path="lab/progression" element={<ProgressionLabPage />} />
          <Route path="lab/metronome" element={<MetronomePage />} />
          <Route path="lab/composition" element={<CompositionPage />} />
          <Route path="library/dictionary" element={<DictionaryPage />} />
          <Route path="library/dictionary/:termId" element={<DictionaryPage />} />
          <Route path="library/chords" element={<ChordLibraryPage />} />
          <Route path="library/scales" element={<ScaleLibraryPage />} />
          <Route path="library/songs" element={<SongsPage />} />
          <Route path="library/songs/:songId" element={<SongsPage />} />
          <Route path="metal" element={<MetalHubPage />} />
          <Route path="metal/genres" element={<GenresPage />} />
          <Route path="metal/genres/:genreId" element={<GenresPage />} />
          <Route path="metal/artists" element={<ArtistsPage />} />
          <Route path="metal/artists/:artistId" element={<ArtistsPage />} />
          <Route path="metal/guitar" element={<GuitarBasicsPage />} />
          <Route path="metal/techniques" element={<TechniquesPage />} />
          <Route path="metal/techniques/:techId" element={<TechniquesPage />} />
          <Route path="metal/gear" element={<GearPage />} />
          <Route path="metal/bass" element={<BassPage />} />
          <Route path="metal/drums" element={<DrumsPage />} />
          <Route path="metal/riff-lab" element={<RiffLabPage />} />
          <Route path="metal/ensemble" element={<EnsemblePage />} />
          <Route path="metal/history" element={<HistoryPage />} />
          <Route path="metal/harmony" element={<MetalHarmonyPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="my" element={<MyLearningPage />} />
          <Route path="my/:tab" element={<MyLearningPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
