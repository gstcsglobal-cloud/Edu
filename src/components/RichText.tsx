// 아주 작은 마크다운: **굵게**, "- " 목록, 줄바꿈, 빈 줄 = 문단. [[용어]] 는 누르면 용어집 시트가 뜨는 밑줄 단추.
import type { ReactNode } from 'react';
import { useOpenTerm } from './GlossaryContext';
import { autoChem } from './Formula';

function Inline({ text }: { text: string }) {
  const open = useOpenTerm();
  const nodes: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[\[([^\]]+)\]\]/g;
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(...autoChem(text.slice(last, m.index), `t${k++}-`));
    if (m[1] !== undefined) {
      nodes.push(<strong key={`b${k++}`}><Inline text={m[1]} /></strong>);
    } else {
      const term = m[2].trim();
      nodes.push(
        <button key={`g${k++}`} type="button" className="term" onClick={() => open(term)}>
          {autoChem(term, `gt${k}-`)}
        </button>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(...autoChem(text.slice(last), `t${k++}-`));
  return <>{nodes}</>;
}

export function InlineText({ text }: { text: string }) {
  return <Inline text={text} />;
}

export function RichText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let para: string[] = [];
  let list: string[] = [];
  const flushPara = () => {
    if (para.length) {
      const k = blocks.length;
      blocks.push(
        <p key={`p${k}`}>
          {para.map((l, i) => (
            <span key={i}>{i > 0 && <br />}<Inline text={l} /></span>
          ))}
        </p>,
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      const k = blocks.length;
      blocks.push(<ul key={`u${k}`}>{list.map((l, i) => <li key={i}><Inline text={l} /></li>)}</ul>);
      list = [];
    }
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (/^\s*-\s+/.test(line)) { flushPara(); list.push(line.replace(/^\s*-\s+/, '')); continue; }
    flushList();
    if (line.trim() === '') { flushPara(); continue; }
    para.push(line);
  }
  flushPara();
  flushList();
  return <div className="rich">{blocks}</div>;
}
