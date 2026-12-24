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
import hauntSong from '../bank/haunt.wav';
import wisp from '../bank/wisp.wav';
import orbitSong from '../bank/orbit.wav';
import nova from '../bank/nova.wav';
import ridgeSong from '../bank/ridge.wav';
import sails from '../bank/sails.wav';
import lanternSong from '../bank/lantern.wav';
import festival from '../bank/festival.wav';
import reefSong from '../bank/reef.wav';
import current from '../bank/current.wav';
import clockSong from '../bank/clock.wav';
import chime from '../bank/chime.wav';
import dragonSong from '../bank/dragon.wav';
import crown from '../bank/crown.wav';
import picnicSong from '../bank/picnic.wav';
import scurry from '../bank/scurry.wav';
import speech from '../bank/dispatch.pcm';
import voyage from '../bank/voyage.pcm';
import secrets from '../bank/secrets.pcm';
import victory from '../bank/victory.wav';

export {samples,speech,voyage,secrets,victory};
const music=[
  [song,lift],[hollowSong,bloom],[neonSong,turbo],[frostSong,flurry],
  [cinderSong,eruption],[desertSong,sirocco],[jungleSong,cascade],[cakeSong,sprinkles],
  [hauntSong,wisp],[orbitSong,nova],[ridgeSong,sails],[lanternSong,festival],
  [reefSong,current],[clockSong,chime],[dragonSong,crown],[picnicSong,scurry],
];
export function decodeMusic(context,id) {
  return Promise.all(music[id-1].map(data=>context.decodeAudioData(data.slice().buffer)));
}
