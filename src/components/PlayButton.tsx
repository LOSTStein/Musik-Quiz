import React from 'react';
import RoundIconButton from './RoundIconButton';
import { PauseIcon, PlayIcon } from './icons';

interface PlayButtonProps {
  playing: boolean;
  disabled: boolean;
  title: string;
  onClick: () => void;
}

const PlayButton: React.FC<PlayButtonProps> = ({ playing, disabled, title, onClick }) => (
  <RoundIconButton
    colorClassName={
      playing ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-[#18d860] hover:bg-[#18d860]/80 text-white'
    }
    onClick={onClick}
    disabled={disabled}
    title={title}
  >
    {playing ? <PauseIcon /> : <PlayIcon className="w-7 h-7" />}
  </RoundIconButton>
);

export default PlayButton;
