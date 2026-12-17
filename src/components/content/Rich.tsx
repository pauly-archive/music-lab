import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

/**
 * 콘텐츠 인라인 문법 렌더러
 *  **굵게**
 *  [[/path|라벨]]  [[term:id|라벨]]  [[lesson:id|라벨]]  [[https://...|라벨]]
 */
const TOKEN = /(\*\*[^*]+\*\*|\[\[[^\]]+\]\])/g;

export function hrefOf(target: string): string {
  if (target.startsWith('term:')) return `/library/dictionary/${target.slice(5)}`;
  if (target.startsWith('lesson:')) return `/learn/${target.slice(7)}`;
  return target;
}

export function Rich({ text }: { text: string }): ReactNode {
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('[[') && part.endsWith(']]')) {
          const [target, label] = part.slice(2, -2).split('|');
          const href = hrefOf(target);
          const text = label ?? target;
          if (/^https?:/.test(href))
            return (
              <a key={i} href={href} target="_blank" rel="noreferrer noopener" className="link">
                {text}
              </a>
            );
          return (
            <Link key={i} to={href} className="link">
              {text}
            </Link>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
