// Self-contained build. The Pages build swaps in web-bank.js.
import samples from '../bank/bay.pcm';
import song from '../bank/score.wav';
import lift from '../bank/lift.wav';
import hollowSong from '../bank/hollow.wav';
import bloom from '../bank/bloom.wav';
import neonSong from '../bank/neon.wav';
import turbo from '../bank/turbo.wav';
import frostSong from '../bank/frost.wav';
import flurry from '../bank/flurry.wav';
import cinderSong from '../bank/cinder.wav';
import eruption from '../bank/eruption.wav';
import desertSong from '../bank/desert.wav';
import sirocco from '../bank/sirocco.wav';
import jungleSong from '../bank/jungle.wav';
import cascade from '../bank/cascade.wav';
import cakeSong from '../bank/cake.wav';
import sprinkles from '../bank/sprinkles.wav';
import speech from '../bank/dispatch.pcm';

export {samples,speech};
const music=[
  [song,lift],[hollowSong,bloom],[neonSong,turbo],[frostSong,flurry],
  [cinderSong,eruption],[desertSong,sirocco],[jungleSong,cascade],[cakeSong,sprinkles],
];
export function decodeMusic(context,id) {
  return Promise.all(music[id-1].map(data=>context.decodeAudioData(data.slice().buffer)));
}
