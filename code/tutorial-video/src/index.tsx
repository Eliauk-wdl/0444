import React from 'react';
import {AbsoluteFill, Composition, registerRoot, useVideoConfig} from 'remotion';
import {Dec08Full, FULL_DURATION} from './Dec08Full';

// Original scene coordinates are 2560×1440. Scale the complete canvas so that
// 1080p exports keep the delivered composition instead of cropping it.
const TutorialCanvas: React.FC = () => {
  const {width} = useVideoConfig();
  return <AbsoluteFill style={{overflow: 'hidden', background: '#080B12'}}>
    <div style={{position: 'absolute', width: 2560, height: 1440, transform: `scale(${width/2560})`, transformOrigin: 'top left'}}>
      <Dec08Full/>
    </div>
  </AbsoluteFill>;
};

registerRoot(() => <>
  <Composition id="Tutorial1080p" component={TutorialCanvas} durationInFrames={FULL_DURATION} fps={30} width={1920} height={1080}/>
  <Composition id="Tutorial2K" component={TutorialCanvas} durationInFrames={FULL_DURATION} fps={30} width={2560} height={1440}/>
</>);
