import {Composition} from 'remotion';
import {Reel, ReelProps} from './Reel';

const defaultProps: ReelProps = {audio: '', words: [], scenes: [], duration: 10};

export const Root = () => (
  <Composition
    id="Reel"
    component={Reel as any}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={300}
    defaultProps={defaultProps}
    calculateMetadata={({props}: any) => ({durationInFrames: Math.ceil(props.duration * 30)})}
  />
);
