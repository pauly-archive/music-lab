import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { audio } from './engine/audio/engine';
import './styles/index.css';

// 모바일 브라우저는 사용자 입력 이후에만 소리를 낼 수 있다. 첫 입력에서 오디오를 준비한다.
const unlock = () => {
  void audio.unlock();
  window.removeEventListener('pointerdown', unlock);
  window.removeEventListener('keydown', unlock);
};
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
