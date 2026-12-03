import React from 'react';
import {AbsoluteFill, Composition, Easing, Img, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

const C = {bg:'#1B1B1D', ink:'#F4F0EB', quiet:'#BCB8B4', accent:'#EF8A72', paper:'#F2EEE8', dark:'#302B2A', line:'#403C3A', paperQuiet:'#6A615D', paperLine:'#D0C7C0', illustration:'#D9D2CC', shadow:'#111113', surface:'#242325'};
const ease = Easing.bezier(.16,1,.3,1);
const clamp = {extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:ease};

function Enter({children, delay=0, style={}}) {
  const frame=useCurrentFrame();
  return <div style={{opacity:interpolate(frame,[delay,delay+20],[0,1],clamp),translate:`0 ${interpolate(frame,[delay,delay+24],[18,0],clamp)}px`,...style}}>{children}</div>;
}

function Avatar({size=190}) {
  const f=useCurrentFrame();
  const pose=f<52?Math.floor(f/13)%4:f<68?4:f<84?5:f<98?6:f<112?7:f<126?8:f<140?9:f<152?10:f<180?11:12;
  return <div style={{width:size,height:size,overflow:'hidden',position:'relative'}}>
    <Img src={staticFile('ahamed-work-think.png')} style={{position:'absolute',width:size*4,height:size*4,maxWidth:'none',left:-(pose%4)*size,top:-Math.floor(pose/4)*size,imageRendering:'pixelated'}} />
  </div>;
}

function Title({index,children,sub}) {
  return <div style={{position:'absolute',top:76,left:76,right:76}}>
    <div style={{color:C.accent,fontSize:18,letterSpacing:3,fontFamily:'monospace',marginBottom:16}}>{index} / THE STUDIO</div>
    <h1 style={{fontSize:49,lineHeight:1.1,letterSpacing:-1.7,fontWeight:550,margin:0,color:C.ink}}>{children}</h1>
    {sub&&<p style={{fontSize:23,color:C.quiet,margin:'15px 0 0'}}>{sub}</p>}
  </div>;
}

function Caption({children}) {
  return <div style={{position:'absolute',bottom:43,left:76,right:76,borderTop:`1px solid ${C.line}`,paddingTop:20,fontSize:23,lineHeight:1.4,color:C.ink}}>{children}</div>;
}

function BubbleScene() {
  const f=useCurrentFrame();
  return <>
    <Title index="01">A thought, while it’s fresh.</Title>
    <Enter delay={152} style={{position:'absolute',left:128,top:230,width:480}}>
      <div style={{background:C.paper,color:C.dark,borderRadius:'43% 42% 38% 36% / 21% 26% 24% 25%',padding:'25px 40px',boxShadow:`7px 9px 0 ${C.shadow}`,rotate:`${Math.sin(f/50)*.6}deg`}}>
        <div style={{fontSize:17,fontFamily:'monospace',letterSpacing:1.4,marginBottom:11}}>DEC 3 / ON MY MIND</div>
        <div style={{fontSize:28,lineHeight:1.2,fontWeight:500}}>Before adding another agent, what would it actually improve?</div>
        <div style={{fontSize:20,marginTop:12,color:C.paperQuiet}}>click me ↓</div>
      </div>
      <span style={{position:'absolute',left:240,bottom:-28,width:20,height:18,borderRadius:'50%',background:C.paper}} />
      <span style={{position:'absolute',left:250,bottom:-49,width:10,height:9,borderRadius:'50%',background:C.paper}} />
    </Enter>
    <div style={{position:'absolute',left:285,top:433}}><Avatar size={190} /></div>
    <Enter delay={23} style={{position:'absolute',left:756,top:318,width:350}}>
      <div style={{fontSize:31,lineHeight:1.35,color:C.accent}}>Something I’m building.<br/>Something I’m learning.<br/>A question worth keeping.</div>
      <svg width="220" height="50" viewBox="0 0 220 50" style={{marginTop:15}}><path d="M3 31c60-18 125-15 207-7m-201 12c74-9 131-9 200-7" fill="none" stroke={C.accent} strokeWidth="3" strokeLinecap="round" strokeDasharray="430" strokeDashoffset={interpolate(f,[30,80],[430,0],clamp)} /></svg>
    </Enter>
    <Caption>Click the thought to go down to “On my mind today.”</Caption>
  </>;
}

function NoteScene() {
  const f=useCurrentFrame();
  return <>
    <Title index="02">A little more than a status update.</Title>
    <Enter style={{position:'absolute',left:132,top:230,width:1000,background:C.paper,color:C.dark,padding:'31px 42px',borderRadius:6,boxShadow:`10px 12px 0 ${C.shadow}`,rotate:interpolate(f,[0,32],[-1.3,-.5],clamp)}}>
      <div style={{display:'flex',justifyContent:'space-between',fontSize:16,fontFamily:'monospace',letterSpacing:1.5,color:C.paperQuiet}}><span>LEARNING / AGENT EVALUATION</span><span>DECEMBER 3, 2026</span></div>
      <h2 style={{fontSize:40,lineHeight:1.17,letterSpacing:-.7,fontWeight:550,maxWidth:830,margin:'20px 0'}}>Before adding another agent, ask what it would actually improve.</h2>
      <p style={{fontSize:25,lineHeight:1.45,margin:'0 0 23px',maxWidth:870}}>A reviewer with a narrower job might catch more. It also adds another model call. Does the extra judgment earn its cost?</p>
      <div style={{fontFamily:'monospace',fontSize:15,color:C.paperQuiet,paddingTop:14,borderTop:`1px solid ${C.paperLine}`}}>A REAL NOTE / A REAL DATE / STILL THINKING IT THROUGH</div>
    </Enter>
    <Caption>Read the idea, the context, and what I want to try next.</Caption>
  </>;
}

function PhotoScene() {
  return <>
    <Title index="03">Keep the moment with the thought.</Title>
    <Enter style={{position:'absolute',left:148,top:240,width:386,height:300,background:C.paper,padding:17,rotate:'-3deg',boxShadow:`8px 10px 0 ${C.shadow}`}}>
      <div style={{height:228,background:C.illustration,position:'relative',overflow:'hidden',display:'grid',placeItems:'center'}}>
        <svg width="240" height="170" viewBox="0 0 240 170" fill="none"><rect x="37" y="27" width="166" height="115" rx="9" stroke={C.paperQuiet} strokeWidth="3" /><circle cx="83" cy="66" r="15" stroke={C.paperQuiet} strokeWidth="3" /><path d="m44 132 56-46 35 29 26-22 35 39" stroke={C.paperQuiet} strokeWidth="3" strokeLinejoin="round" /></svg>
      </div>
      <div style={{fontFamily:'monospace',fontSize:15,color:C.paperQuiet,textAlign:'center',marginTop:16}}>AN OPTIONAL PHOTO / ILLUSTRATION</div>
    </Enter>
    <Enter delay={16} style={{position:'absolute',left:638,top:268,width:470}}>
      <div style={{fontFamily:'monospace',fontSize:17,color:C.accent,letterSpacing:2,marginBottom:25}}>THE SAME DAY. THE SAME STORY.</div>
      <p style={{fontSize:33,lineHeight:1.28,margin:'0 0 23px',color:C.ink}}>A photo can sit beside the note it belongs to.</p>
      <p style={{fontSize:24,lineHeight:1.45,margin:0,color:C.quiet}}>One useful highlight from the day, with the details worth remembering.</p>
    </Enter>
    <Caption>A photo belongs to its own note. This picture is just an illustration.</Caption>
  </>;
}

function NextScene() {
  const f=useCurrentFrame();
  return <>
    <Title index="04">A notebook that grows with me.</Title>
    <Enter style={{position:'absolute',left:112,top:252,width:1038,display:'flex',alignItems:'center',gap:24}}>
      <div style={{width:310,border:`1px solid ${C.line}`,borderRadius:18,padding:28,height:213,background:C.surface}}>
        <div style={{fontFamily:'monospace',fontSize:16,color:C.accent,letterSpacing:1.8}}>A DAILY CHECK-IN</div>
        <div style={{fontSize:31,lineHeight:1.25,marginTop:22}}>A photo.<br/>A thought.<br/>Sent to Instinct.</div>
      </div>
      <svg width="110" height="36" viewBox="0 0 110 36" fill="none"><path d="M5 18h94m-14-12 14 12-14 12" stroke={C.accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="140" strokeDashoffset={interpolate(f,[14,55],[140,0],clamp)}/></svg>
      <div style={{flex:1,background:C.paper,color:C.dark,borderRadius:8,padding:28,height:213}}>
        <div style={{fontFamily:'monospace',fontSize:16,color:C.paperQuiet,letterSpacing:1.8}}>A HIGHLIGHT HERE</div>
        <div style={{fontSize:31,lineHeight:1.3,marginTop:22,maxWidth:430}}>The useful part of the day,<br/>kept in an open notebook.</div>
        <div style={{fontFamily:'monospace',fontSize:15,marginTop:23,color:C.paperQuiet}}>PLANNED / NOT CONNECTED YET</div>
      </div>
    </Enter>
    <Enter delay={30} style={{position:'absolute',left:120,top:520,fontSize:22,color:C.quiet}}>For now, the notebook starts with one real day. More to come.</Enter>
    <Caption>Next: connect daily check-ins. Today: a first note, ready to explore.</Caption>
  </>;
}

function StudioTour() {
  const {fps}=useVideoConfig();
  const frame=useCurrentFrame();
  return <AbsoluteFill style={{background:C.bg,fontFamily:'Arial, Helvetica, sans-serif',color:C.ink}}>
    <div style={{position:'absolute',left:76,top:31,fontFamily:'monospace',fontSize:15,letterSpacing:1.4,color:C.quiet}}>AHAMED FOFANA / HOW THIS WORKS</div>
    <div style={{position:'absolute',right:76,top:31,fontFamily:'monospace',fontSize:15,color:C.quiet}}>00:{String(Math.floor(frame/fps)).padStart(2,'0')} / 00:32</div>
    <Sequence from={0} durationInFrames={8*fps}><BubbleScene /></Sequence>
    <Sequence from={8*fps} durationInFrames={8*fps}><NoteScene /></Sequence>
    <Sequence from={16*fps} durationInFrames={8*fps}><PhotoScene /></Sequence>
    <Sequence from={24*fps} durationInFrames={8*fps}><NextScene /></Sequence>
    <div style={{position:'absolute',left:76,bottom:20,height:2,width:1128,background:C.line}}><div style={{height:2,background:C.accent,width:`${frame/(32*fps-1)*100}%`}} /></div>
  </AbsoluteFill>;
}

registerRoot(()=> <Composition id="StudioTour" component={StudioTour} durationInFrames={960} fps={30} width={1280} height={720} />);
