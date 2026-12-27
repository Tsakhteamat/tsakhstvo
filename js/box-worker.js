// Окремий потік для звуку, щоб сторінка не завмирала, поки він рахується
import { renderTrack } from './box-music.js';
import { renderAmbience } from './box-ambience.js';

onmessage = ({ data: { kind, number } }) => {
    const channels = kind === 'track' ? renderTrack(number) : renderAmbience(number);
    postMessage(channels, channels.map(channel => channel.buffer));
};
