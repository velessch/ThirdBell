import React from 'react';
import {Snowflake,Check,MessageCircleMore,ArrowLeftRight} from 'lucide-react';

export function Snow(){
 return <div aria-hidden="true" className="snow">{Array.from({length:46},(_,i)=><i key={i} style={{left:((i*73)%101)+'%',width:2+i%5,opacity:0.23+(i%7)*.09,animationDuration:11+i%13+'s',animationDelay:-((i*19)%25)+'s'}}/>)}</div>
}

export function Title(){
 return <h1 aria-label="До третьего звонка" className="logo">
 <svg viewBox="0 0 600 330" aria-hidden="true" overflow="visible">
  <defs>
   <linearGradient id="cream" x2="0" y2="1"><stop stopColor="white"/><stop offset=".57" stopColor="#fff7df"/><stop offset="1" stopColor="#ffda95"/></linearGradient>
   <linearGradient id="gold" x2="0" y2="1"><stop stopColor="#fff6b6"/><stop offset=".43" stopColor="#ffdc73"/><stop offset="1" stopColor="#ff9d32"/></linearGradient>
   <path id="star" d="M0 -23 Q2 -3 16 0 Q2 2 0 23 Q-2 2 -16 0 Q-2 -3 0 -23" fill="#ffdf85"/>
   <g id="swirl"><path d="M0 0 Q27 -15 74 -4 Q38 -8 0 0M13 10 Q45 -7 92 0 Q49 -2 13 10" fill="#fbc163"/><use href="#star" transform="translate(82 -4) scale(.53)"/></g>
  </defs>
  <g transform="rotate(-5 300 155)" strokeLinejoin="round" textAnchor="middle" paintOrder="stroke">
    {['До третьего','звонка'].map((line,i)=><g key={line} fontSize={i?170:105} fill={i?'url(#gold)':'url(#cream)'}>
       {[['#061b2f',20,11], [i?'#8b341a':'#8d4530',10,7],[i?'#bd5a18':'#b77244',4,4],['transparent',0,0]].map(([stroke,sw,dy],n)=><text key={n} x="300" y={(i?271:126)+dy} stroke={stroke} strokeWidth={sw} textLength={i?384:551} lengthAdjust="spacingAndGlyphs">{line}</text>)}
    </g>)}
    <use href="#swirl" transform="translate(8 231)"/><use href="#swirl" transform="translate(593 230) scale(-1 1)"/>
    <use href="#star" transform="translate(142 39) scale(.73)"/><use href="#star" transform="translate(116 51) scale(.32)"/>
    <use href="#star" transform="translate(550 50)"/><use href="#star" transform="translate(576 71) scale(.42)"/>
    <use href="#star" transform="translate(47 155) scale(.48)"/>
  </g>
 </svg></h1>
}

export const shapeNames=['Рыжая коса','Красный колпак','Очки','Лётчик','Зелёный колпак','Синий колпак','Белая шапка','Красный бант','Синее платье','Зелёная накидка'];
export function rider(n,joy=false){return '/art/rider-'+n+'-'+(joy?'joy':'idle')+'.webp'}
export function Shape({n=0,happy=false}){
  return <img className={'shape '+(happy?'happy':'')} draggable={false} src={rider(n,happy)} alt={shapeNames[n]+(happy?', радость':'')} />;
}

export function Toy({index=0,className=''}) {
 return <span aria-hidden="true" className={'toy '+className} style={{backgroundPosition:(index%3)*50+'% '+Math.floor(index/3)*50+'%'}}/>;
}
export function Envelope({done=false}){
 return <svg aria-hidden="true" className="env" viewBox="0 0 160 110">
 <rect x="4" y="5" width="152" height="100" rx="8" fill="#ffe3ac" stroke="#b97c46" strokeWidth="3"/>
 <path d="M7 102L78 44 153 102" fill="#ffedc4" stroke="#d49b61" strokeWidth="2"/>
 <path d="M6 11Q6 5 14 5H146Q155 5 154 11L87 66Q80 72 73 66Z" stroke="#cf955d" strokeWidth="2" fill="#fff7d6"/>
 <circle cx="80" cy="58" r="19" stroke={done?'#155143':'#9e2714'} fill={done?'#25806b':'#bb301e'} strokeWidth="4"/>
 {done?<Check x="68" y="46" size="24" color="#fff6d1" strokeWidth="4"/>:<Snowflake x="68" y="46" size="24" color="#ffd979"/>}
 </svg>
}
export function IntroPictures({i}){
 return <div className={'picture pic'+i} aria-hidden="true">{i===0?<><Envelope/><Toy index={1}/></>:i===1?<><MessageCircleMore/><MessageCircleMore/></>:<><Toy index={2}/><ArrowLeftRight/><Toy index={4}/></>}</div>
}
