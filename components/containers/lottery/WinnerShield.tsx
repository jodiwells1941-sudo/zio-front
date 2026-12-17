import { useId } from "react";

export function Laurels({right=false}:{right?:boolean}) { return <svg aria-hidden="true" viewBox="0 0 22 50" style={{width:22,height:38,flexShrink:0,transform:right?'scaleX(-1)':undefined}} fill="#efc84d"><path d="M19 47Q0 30 12 5" fill="none" stroke="#efc84d"/>{[0,1,2,3,4,5].map(n=><g key={n} transform={`translate(${n<3?9-n*2:3+(n-3)*2} ${8+n*6})`}><ellipse rx="2.3" ry="5" transform="rotate(-35)"/><ellipse cx="6" cy="1" rx="2" ry="4.5" transform="rotate(40 6 1)"/></g>)}</svg> }
export default function WinnerShield({ rank }: { rank: number }) {
  const id = useId();
  const leaves = [
    [11, 31, -23], [9, 39, -31], [9, 47, -42], [12, 55, -49],
    [17, 62, -53], [24, 68, -63], [32, 72, -72],
  ];
  return (
    <svg viewBox="0 0 84 82" width="100%" height="100%" role="img" aria-label={`Rank ${rank}`}>
      <defs>
        <linearGradient id={`${id}-face`} x2="0" y2="1">
          <stop stopColor="var(--artwork-color, var(--shield-face, var(--winner-accent, var(--result-accent, var(--lottery-primary)))))" />
          <stop offset="1" stopColor="#090812" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x2=".35" y2="1">
          <stop stopColor="#fff5aa" />
          <stop offset=".53" stopColor="#f5ce45" />
          <stop offset="1" stopColor="#aa6b10" />
        </linearGradient>
      </defs>
      <path d="M17 12Q33 13 42 6Q51 13 67 12L63 44Q59 57 42 69Q25 57 21 44Z"
        fill={`url(#${id}-face)`} stroke={`url(#${id}-gold)`} strokeWidth="2" />
      <path d="M22 17Q34 17 42 11Q50 17 62 17L59 42Q56 54 42 63Q28 54 25 42Z"
        fill="none" stroke="#fff5aa" strokeOpacity=".4" />
      {[false, true].map(right => (
        <g key={String(right)} transform={right ? "translate(84 0) scale(-1 1)" : undefined}
          fill={`url(#${id}-gold)`}>
          <path d="M43 77C22 73 8 61 12 32" fill="none" stroke="#dfae34" strokeWidth="1.6" />
          {leaves.map(([x, y, angle]) => (
            <g key={y} transform={`translate(${x} ${y}) rotate(${angle})`}>
              <path d="M0 4Q-6 0-3-8Q1-5 0 4M1 5Q-1-2 5-7Q7-1 1 5" />
            </g>
          ))}
        </g>
      ))}
      <text x="42" y="47" textAnchor="middle" fill="#fff" fontSize="38" fontWeight="800">{rank}</text>
    </svg>
  );
}
