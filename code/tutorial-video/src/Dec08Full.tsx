import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {FlowBg} from './v2/kit/FlowBg';
import {AccentTitle} from './v2/kit/AccentTitle';
import {ChromeCard} from './v2/kit/ChromeCard';
import {RecedeStack} from './v2/kit/RecedeStack';
import {Subtitle} from './v2/kit/Subtitle';
import {FONTS} from './v2/kit/fonts';
import {Ornament} from './v2/kit/chrome';
import cues from './dec08-cues.json';

const C={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
const F=(s:number)=>Math.round(s*30);
const gold='#E9B94F';
const fig=(n:number)=>`dec08/fig-${String(n).padStart(2,'0')}.png`;
const Title:React.FC<{text:string;hi:string|string[];x?:number;y?:number;size?:number;width?:number}>=({text,hi,y=62,size=82})=>{
 const english=Array.isArray(hi)?hi.join(' / '):hi;
 return <div style={{position:'absolute',left:0,top:y,width:'100%',display:'flex',flexDirection:'column',alignItems:'center',textAlign:'center',pointerEvents:'none',zIndex:4}}>
  <div style={{display:'flex',alignItems:'center',gap:24,marginBottom:12}}><Ornament color="rgba(233,185,79,.78)" width={170}/><div style={{fontFamily:FONTS.accent,fontSize:27,fontWeight:800,letterSpacing:6,color:'#E9B94F',textTransform:'uppercase'}}>{english}</div><Ornament color="rgba(233,185,79,.78)" width={170}/></div>
  <div style={{fontFamily:FONTS.display,fontWeight:900,fontStyle:'italic',fontSize:Math.min(size,88),lineHeight:1.05,color:'#F5F5F3',textShadow:'0 4px 0 #090a0d, 0 0 12px rgba(0,0,0,.45)',whiteSpace:'pre-wrap',maxWidth:'92%'}}>{text}</div>
 </div>;
};

const Pop:React.FC<{children:React.ReactNode;at?:number;style?:React.CSSProperties}>=({children,at=0,style})=>{
 const f=useCurrentFrame()-at; const p=spring({frame:f,fps:30,config:{damping:13,stiffness:150,mass:.85}});
 return <div style={{...style,opacity:Math.min(1,p),transform:`translateY(${(1-p)*64}px) scale(${.88+.12*p})`}}>{children}</div>;
};
const ASPECT:Record<string,number>={'fig-01.png':1448/1086,'fig-02.png':1448/1086,'fig-03.png':1448/1086,'fig-04.png':759/381,'fig-05.png':1448/1086,'fig-06.png':763/299,'fig-07.png':447/597,'fig-08.png':1448/1086,'01-cafe-occupied.png':16/9,'02-cafe-empty.png':16/9,'03-street-running.png':16/9,'06-door-closed.png':16/9};
const Picture:React.FC<{src:string;x?:number;y?:number;w?:number;h?:number;active?:boolean;at?:number;focusAt?:number;zoom?:number;pos?:string;contain?:boolean}>=({src,x=380,y=360,w=1800,h=760,active=true,at=0,focusAt=at,zoom=1,pos='50% 50%',contain=true})=>{
 const f=useCurrentFrame();const p=spring({frame:f-at,fps:30,config:{damping:13,stiffness:145,mass:.85}});
 const g=interpolate(f,[focusAt+4,focusAt+34],[0,1],C);
 const ar=ASPECT[src.split('/').pop()||'']||16/9; const iw=contain?Math.min(w,h*ar):w; const ih=contain?Math.min(h,w/ar):h;
 return <div style={{position:'absolute',left:x+(w-iw)/2,top:y+(h-ih)/2,width:iw,height:ih,opacity:Math.min(1,p),transform:`translateY(${(1-p)*65}px) scale(${.9+.1*p})`,borderRadius:28,boxShadow:'0 28px 70px #0007'}}>
  <div style={{position:'absolute',inset:0,borderRadius:28,overflow:'hidden',border:'2px solid #575c63'}}><Img src={staticFile(src)} style={{width:'100%',height:'100%',objectFit:contain?'contain':'cover',objectPosition:pos,transform:`scale(${zoom})`,transformOrigin:pos}}/></div>
  {active&&<svg width={iw} height={ih} style={{position:'absolute',inset:0,overflow:'visible'}}><rect x={1.5} y={1.5} width={iw-3} height={ih-3} rx={28} fill="none" stroke={gold} strokeWidth={3} pathLength="1" strokeDasharray="1" strokeDashoffset={1-g}/></svg>}
 </div>;
};
const Note:React.FC<{text:string;x?:number;y?:number;active?:boolean;w?:number;number?:string;at?:number}>=({text,x=150,y=700,active=true,w,number,at=0})=><Pop at={at} style={{position:'absolute',left:x,top:y}}><ChromeCard title={text} width={w??Math.min(2200,Math.max(430,text.length*78+170))} height={180} layout="bar" active={active} number={number} animateFrom={null}/></Pop>;
const Split:React.FC<{title:string;hi:string|string[];src:string;note?:string;zoom?:number;pos?:string}>=({title,hi,src,zoom,pos})=><><Title text={title} hi={hi}/><Picture src={src} x={380} y={350} w={1800} h={760} zoom={zoom} pos={pos}/></>;
const Shot:React.FC<{start:number;end:number;children:React.ReactNode}>=({start,end,children})=><Sequence from={F(start)} durationInFrames={F(end)-F(start)}>{children}</Sequence>;
const Workflow:React.FC=()=>{const f=useCurrentFrame();const active=f<F(2.64)?0:f<F(4.84)?1:2;return <><Title text="收集素材，再交给 Claude" hi={['素材','Claude']}/>{['GPT 收集','打包上传','Claude 解包'].map((t,i)=><React.Fragment key={t}><Note text={t} x={150+i*790} y={460} w={680} number={`0${i+1}`} at={i*8} active={i===active}/>{i<2&&<div style={{position:'absolute',left:865+i*790,top:505,fontSize:64,color:'#777b83'}}>&rarr;</div>}</React.Fragment>)}<Picture src={fig(4)} x={170} y={760} w={1040} h={370} active={false}/><div style={{position:'absolute',left:1370,top:815,width:850,color:'#c1c3c8',fontFamily:FONTS.heading,fontSize:55,lineHeight:1.6}}>{'壁纸 · 图标 · 头像'}<br/><span style={{color:gold}}>{'从参考图到真实素材'}</span></div></>};
const TypeDemo:React.FC<{shadow?:boolean}>=({shadow=false})=><><Title text={shadow?'桌面文字，还需要阴影':'细节差在：像素字体'} hi={shadow?'阴影':'像素字体'}/><Picture src={fig(5)} x={140} y={330} w={1040} h={800} active={false}/><div style={{position:'absolute',left:1350,top:390,width:1000}}><Pop><ChromeCard title={shadow?'白字 + 黑色阴影':'像素感，才有年代感'} width={990} height={200} layout="bar" active animateFrom={null}/></Pop><Pop at={10} style={{marginTop:95}}><div style={{fontSize:90,color:'white',fontFamily:shadow?FONTS.heading:'SimSun, serif',textShadow:shadow?'5px 6px 0 #000, 0 3px 10px #000':'none',background:'linear-gradient(#3561b1,#7199ca)',padding:'54px 50px',borderRadius:24,border:'2px solid #5b6068'}}>{'我的电脑　QQ'}</div></Pop><div style={{marginTop:65,color:'#9a9ea5',fontFamily:FONTS.heading,fontSize:40}}>{'字体、边缘与阴影，一起调整'}</div></div></>;
const Story:React.FC=()=>{const f=useCurrentFrame();const steps=[{at:0,src:'01-cafe-occupied.png',title:'我在网吧',hi:'网吧'},{at:F(1.8),src:fig(8),title:'朋友发来消息：赶紧跑',hi:'赶紧跑'},{at:F(5.6),src:'03-street-running.png',title:'外面，突然吵起来了',hi:'外面'},{at:F(13.68),src:'06-door-closed.png',title:'网管把门锁上了',hi:'门锁上了'},{at:F(19.4),src:'02-cafe-empty.png',title:'接下来，故事开始了',hi:'故事开始了'}];const current=[...steps].reverse().find(s=>f>=s.at)??steps[0];return <><RecedeStack blur={2} layers={steps.map(s=>({at:s.at,node:<Picture src={s.src} x={650} y={300} w={1700} h={800}/> }))}/><Title text={current.title} hi={current.hi}/><div style={{position:'absolute',left:150,top:520,width:420}}>{['网吧','消息','街道','封门'].map((t,i)=><div key={t} style={{marginBottom:30,color:f>=steps[i].at?gold:'#5e646c',fontSize:53,fontFamily:FONTS.heading}}>{String(i+1).padStart(2,'0')}?{t}</div>)}</div></>};
const Closing:React.FC=()=>{const f=useCurrentFrame();const show=f>=F(7);return <><Title text={f<F(19.64)?'制作同款模拟恐怖视频':'源码与流程，已经整理好了'} hi={f<F(19.64)?'模拟恐怖':['源码','流程']} size={110}/><div style={{position:'absolute',left:150,top:360}}><ChromeCard title="完整源码" width={690} height={560} number="01" active={show} pill="项目文件" animateFrom={0}/></div><div style={{position:'absolute',left:935,top:360}}><ChromeCard title="制作 Skill" width={690} height={560} number="02" active={f>=F(9.6)} pill="制作流程" animateFrom={8}/></div><Picture src={fig(8)} x={1730} y={360} w={680} h={560} active={false} at={16}/>{f>=F(12.2)&&<Note text={f<F(17.76)?'主页群 / 私信':'全流程教学 · 下期见'} x={580} y={1020} w={1400}/>}</>};

export const FULL_DURATION=4475;
export const Dec08Full:React.FC=()=>{
 const f=useCurrentFrame();const insert=F(117.59);const voiceTotal=F(139.134);
 return <AbsoluteFill style={{background:'#080B12',fontFamily:FONTS.heading}}>
  <FlowBg theme="dark" blur={150} opacity={1.05}/>
  <Shot start={0} end={5.32}><Split title={'千禧年代\n电脑界面'} hi="千禧年代" src={fig(8)} note="从一张参考图开始"/></Shot>
  <Shot start={5.32} end={8.08}><Split title={'模拟恐怖\n怎么制作？'} hi="模拟恐怖" src="02-cafe-empty.png"/></Shot>
  <Shot start={8.08} end={9.72}><Title text="第一步，复刻界面" hi="第一步" y={340} size={170}/><Note text="参考图 → Claude → 复刻" x={150} y={690} w={2200}/></Shot>
  <Shot start={9.72} end={16.44}><Title text="把参考图交给 Claude" hi={['参考图','Claude']}/><Picture src={fig(1)}/></Shot>
  <Shot start={16.44} end={24.04}><Split title={'GPT 生成的\n千禧桌面'} hi={['GPT','千禧桌面']} src={fig(1)} note="作为界面复刻的参考"/></Shot>
  <Shot start={24.04} end={28.88}><Title text={'一个反常识：\nClaude 无法完全复刻'} hi={['反常识','无法完全复刻']} y={380} size={150}/></Shot>
  <Shot start={28.88} end={35.24}><Split title={'缺少的\n是真实素材'} hi="真实素材" src={fig(4)} note="图片下载权限受限"/></Shot>
  <Shot start={35.24} end={38.92}><Title text="第一版：先还原框架" hi="第一版"/><Picture src={fig(2)}/></Shot>
  <Shot start={38.92} end={44}><Title text="让 GPT 收集壁纸和图标" hi={['GPT','壁纸和图标']}/><Picture src={fig(3)} x={150} y={345} w={1070} h={815} active={false}/><Picture src={fig(4)} x={1330} y={345} w={1070} h={815} at={8}/></Shot>
  <Shot start={44} end={50.92}><Workflow/></Shot>
  <Shot start={50.92} end={55.56}><Title text="第二版：素材到位了" hi="第二版"/><Picture src={fig(5)}/></Shot>
  <Shot start={55.56} end={61.48}><TypeDemo/></Shot><Shot start={61.48} end={67.36}><TypeDemo shadow/></Shot>
  <Shot start={67.36} end={72.32}><Split title={'应该选\n什么字体？'} hi="什么字体" src={fig(6)} note="询问字体方案"/></Shot>
  <Shot start={72.32} end={76.88}><Split title={'GPT 搜索\n下载并上传'} hi={['GPT','上传']} src={fig(7)} note="把字体文件交给 Claude"/></Shot>
  <Shot start={76.88} end={80.92}><Title text="最终版：补齐字体与阴影" hi={['字体','阴影']}/><Picture src={fig(8)}/></Shot>
  <Shot start={80.92} end={83.8}><Split title={'画面风格\n就此定下来'} hi="画面风格" src={fig(8)} note="桌面 · QQ · 像素文字"/></Shot>
  <Shot start={83.8} end={91.92}><Title text="下一步，讨论模拟恐怖剧本" hi={['下一步','模拟恐怖']}/><Note text="场景：2005 年网吧" x={150} y={430} w={1040} number="01"/><Note text="触发：一条朋友消息" x={1370} y={430} w={1040} number="02" at={9}/><Picture src="01-cafe-occupied.png" x={150} y={740} w={1040} h={430} active={false}/><Picture src="02-cafe-empty.png" x={1370} y={740} w={1040} h={430} active={false} at={9}/></Shot>
  <Shot start={91.92} end={114.72}><Story/></Shot><Shot start={114.72} end={117.59}><Title text="成片如下" hi="成片" y={490} size={225}/></Shot>
  <Sequence from={insert} durationInFrames={300}><OffthreadVideo src={staticFile('film-excerpt.mp4')} style={{width:'100%',height:'100%',objectFit:'contain'}}/></Sequence><Shot start={127.59} end={149.1667}><Closing/></Shot>
  {f<insert||f>=insert+300?<AbsoluteFill style={{pointerEvents:'none',background:'linear-gradient(0deg,#080b12cc,transparent 18%)'}}/>:null}<Subtitle cues={cues} fontSize={58} bottom={64}/>
  <Sequence durationInFrames={insert}><Audio src={staticFile('dec08/voice.wav')}/></Sequence><Sequence from={insert+300} durationInFrames={voiceTotal-insert}><Audio src={staticFile('dec08/voice.wav')} trimBefore={insert}/></Sequence>
  {[8.08,16.44,35.24,50.92,70.08,76.88].map((t,i)=><Sequence key={t} from={F(t)} durationInFrames={30}><Audio src={staticFile(i%3===0?'sfx/whoosh-01.wav':i%3===1?'sfx/pop-04.wav':'sfx/ding-03.wav')} volume={.15}/></Sequence>)}
 </AbsoluteFill>;
};
