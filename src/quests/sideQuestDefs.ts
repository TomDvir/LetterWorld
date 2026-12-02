import { SIDE } from '../world/sidePlaces';
import { PLACES_D } from '../world/zones';
import type { SideQuestDef } from './sideQuest';

/** The four extra storylines (decisions 62 to 65). */
export const SIDE_QUESTS: SideQuestDef[] = [
  {
    id: 'mammoth', land: 'A', title: 'The great mammoth hunt', giver: 'atlas', giverName: 'Atlas', place: SIDE.atlas,
    intro: ['Psst! I am Atlas, the best tracker in the valley. Last night the ground shook. Giant footprints!', 'It is a MAMMOTH. It is big, hairy and probably hungry. Help me hunt it and I will give you my best spear.', 'First, find three giant footprints. Walk into each one.'],
    reminder: ['Footprints, bait, mammoth. In that order. I will wait here and think about spears.'],
    ready: ['The mammoth is beaten! The valley shook again, but this time from cheering.', 'Here is the Mammoth Tusk Spear. It is very long. Please do not poke the chief.'],
    thanks: ['That spear suits you! Mammoths are scared of you now. Not very scared. A bit.'],
    steps: [
      { kind: 'visit', text: 'Find the three giant footprints.', label: 'Giant footprint', coins: 15, points: SIDE.footprints, radius: 3.2, start: 'Giant footprints lead through the valley!' },
      { kind: 'kill', text: 'Beat three wild boars to get bait.', label: 'Boars', coins: 15, type: 'boar', count: 3, place: SIDE.atlas },
      { kind: 'visit', text: 'Put the bait at the Quiet Meadow.', label: 'Quiet Meadow', coins: 10, points: [SIDE.bait], radius: 4 },
      { kind: 'boss', text: 'Beat the Mammoth!', label: 'The Mammoth', coins: 20, type: 'mammoth', place: SIDE.mammoth, start: 'The Mammoth comes to the bait!' },
    ],
    reward: { weapon: 'tusk_spear', text: 'Mammoth Tusk Spear' },
  },
  {
    id: 'bull', land: 'B', title: 'The runaway golden bull', giver: 'bertha', giverName: 'Bertha', place: SIDE.bertha,
    intro: ['Oh dear, oh dear! I am Bertha the cowherd. My golden bull broke the fence and ran off!', 'He is shiny, he is angry, and he is very, very fast. Please calm him down and send him home.', 'First follow his hoof prints. Walk into each one.'],
    reminder: ['Hoof prints, wheat, then the bull. He loves wheat. He loves running more.'],
    ready: ['You calmed the Golden Bull! He is back in his pen eating wheat like nothing happened.', 'Take this Golden Bull Axe, made from his horn. It is very shiny. Do not show it to the bull.'],
    thanks: ['The bull says thank you. Well, he said moo. I think it means thank you.'],
    steps: [
      { kind: 'visit', text: 'Follow the three hoof prints.', label: 'Hoof print', coins: 15, points: SIDE.hoofprints, radius: 3.2, start: 'Big hoof prints lead south-west!' },
      { kind: 'visit', text: 'Collect three sheaves of wheat from the farm.', label: 'Wheat sheaf', coins: 15, points: SIDE.sheaves, radius: 2.8 },
      { kind: 'boss', text: 'Calm the Golden Bull (beat it down until it calms).', label: 'The Golden Bull', coins: 30, type: 'goldbull', place: SIDE.bull, start: 'The Golden Bull snorts and charges!' },
    ],
    reward: { weapon: 'bull_axe', text: 'Golden Bull Axe' },
  },
  {
    id: 'race', land: 'C', title: 'The great chariot race', giver: 'cassian', giverName: 'Cassian', place: SIDE.cassian,
    intro: ['Ave, little letter! I am Cassian, the charioteer. Today is the Great Chariot Race and my best racer has a stomachache.', 'Take my chariot! Three laps round the track against three rivals. First across the line wins the golden laurel.', 'Talk to me again when you are ready. The race starts at once!'],
    reminder: ['Ready? Three laps round the track. Do not cut the corners too much. The rivals bite. Well, the horses bite.'],
    ready: ['You won the Great Chariot Race! The crowd is screaming your name!', 'Here is the Charioteer\'s Whip and the golden laurel. Wear it with pride. And tell my racer he can have his stomachache back.'],
    thanks: ['Champion! My racers are still talking about you. Mostly they are crying. Happy tears.'],
    steps: [
      { kind: 'race', text: 'Win the chariot race: three laps round the track.', label: 'The race track', coins: 60, place: SIDE.race },
    ],
    reward: { weapon: 'whip', text: 'Charioteer\'s Whip and the golden laurel' },
  },
  {
    id: 'sword', land: 'D', title: "The knight's lost sword", giver: 'duncan', giverName: 'Duncan', place: SIDE.duncan,
    intro: ['Ahoy, young letter! I am Duncan, the oldest knight in the land. Years ago I broke my Dragon-slayer Blade in three pieces. Do not ask how. It involved a sneeze.', 'The pieces are lying around the kingdom, and the dark knights want them. Find all three, beat four dark knights, and bring everything to Dunstan the blacksmith.', 'First find the three shiny pieces. Walk into each one.'],
    reminder: ['Three pieces, four dark knights, then Dunstan. I would help, but my knees are older than the castle.'],
    ready: ['Dunstan put the blade back together! It is better than new.', 'Take the Dragon-slayer Blade. It glows when a dragon is near. It also glows when I am hungry. Mostly the second one.'],
    thanks: ['That blade looks wonderful on you! The dragon has been very quiet. I wonder why.'],
    steps: [
      { kind: 'visit', text: 'Find the three pieces of the broken blade.', label: 'Blade piece', coins: 15, points: SIDE.shards, radius: 3.2, start: 'Shiny pieces of a broken blade lie around the kingdom!' },
      { kind: 'kill', text: 'Beat four dark knights who want the pieces.', label: 'Dark knights', coins: 20, type: 'darkknight', count: 4, place: SIDE.duncan },
      { kind: 'visit', text: 'Bring the pieces to Dunstan the blacksmith.', label: 'Dunstan', coins: 25, points: [PLACES_D.dunstan], radius: 4 },
    ],
    reward: { weapon: 'dragon_blade', text: 'Dragon-slayer Blade' },
  },
  {
    id: 'train', land: 'Z', title: 'The train station rescue', giver: 'zelda', giverName: 'Zelda', place: SIDE.zelda,
    intro: ['Help! I am Zelda, the station master. The robot driver pressed the wrong button and the train is rolling away!', 'There are three emergency buttons along the platform. Press all three before it reaches the end of the track, in 75 seconds!', 'Talk to me again and the train starts. Be quick!'],
    reminder: ['Three red emergency buttons on the platform. 75 seconds. Do not forget to breathe.'],
    ready: ['The train is stopped! Nobody was hurt, except the buffers.', 'Take this Stun Baton. It makes robots stand still. It also works on trains. Probably.'],
    thanks: ['The trains run on time again. Mostly. Sometimes. Thank you!'],
    steps: [
      { kind: 'buttons', text: 'Press the three emergency buttons on the platform before the train crashes.', label: 'Emergency buttons', coins: 60, count: 3, place: SIDE.zelda },
    ],
    reward: { weapon: 'stun_baton', text: 'Stun Baton' },
  },
];
