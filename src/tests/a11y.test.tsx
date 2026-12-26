// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Segmented } from '@/components/ui';

const sources = import.meta.glob<string>('/src/**/*.tsx', { query: '?raw', import: 'default', eager: true });

afterEach(cleanup);

describe('접근성 점검에서 고친 것', () => {
  it('고르기 버튼은 radio 역할에 맞게 aria-checked 만 씁니다', () => {
    render(<Segmented label="기간" value="a" onChange={() => {}} options={[{ value: 'a', label: '가' }, { value: 'b', label: '나' }]} />);
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    expect(radios.every((r) => !r.hasAttribute('aria-pressed'))).toBe(true);
  });

  it('초점을 받을 수 있는 요소에서 초점 테두리를 지우지 않습니다', () => {
    const files = Object.entries(sources).filter(([, s]) => s.includes('outline-none'));
    expect(files.map(([f]) => f)).toEqual([]);
    expect(Object.keys(sources).length).toBeGreaterThan(50);
  });
});
