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
    id: 'watch', land: 'A', title: 'The night watch', giver: 'ayla', giverName: 'Ayla', place: SIDE.ayla,
    intro: ['Psst! I am Ayla. Tonight the raptors will come for our village, I can smell them. We need a night watch, and our fire is almost out!', 'First, bring three armfuls of firewood from the edges of the valley. Walk into each pile.', 'Then go to the lookout and keep the raptors away. Three waves!'],
    reminder: ['Firewood first, then the lookout. Raptors come in waves, three raptors each. Do not let them eat the village. Or me.'],
    ready: ['The village is safe, and the fire burns bright! The raptors ran off to tell their friends.', 'Take this Flame Club. It glows when it swings. It is also very good for toasting bread.'],
    thanks: ['What a night! The raptors still look at our village and then at their feet. They know.'],
    steps: [
      { kind: 'visit', text: 'Collect three armfuls of firewood.', label: 'Firewood', coins: 15, points: SIDE.firewood, radius: 3.2, start: 'Firewood piles lie at the edges of the valley!' },
      { kind: 'defend', text: 'Keep the night watch at the lookout: beat three waves of raptors.', label: 'The lookout', coins: 45, type: 'raptor', count: 3, waves: 3, place: SIDE.watch, radius: 9 },
    ],
    reward: { weapon: 'fire_club', text: 'Flame Club' },
  },
  {
    id: 'harvest', land: 'B', title: 'The harvest dash', giver: 'boris', giverName: 'Boris', place: SIDE.boris,
    intro: ['Help! I am Boris. A storm is coming and my three haystacks are still in the far field! If they get wet, there will be no bread this winter.', 'Run to all three haystacks before the clock runs out and cover them. You only have 70 seconds, so do not stop for a chat.', 'Talk to me when you are ready, and the clock starts.'],
    reminder: ['Three haystacks in the far fields, 70 seconds. Talk to me and run! If you are too slow, we try again.'],
    ready: ['The haystacks are covered, and the storm is just rain now! You are the fastest farmer in the land.', 'Take this Harvest Scythe. It is a bit too sharp for wheat. But very good for wolves.'],
    thanks: ['We had so much bread this winter! Thank you, fast friend.'],
    steps: [
      { kind: 'timed', text: 'Run to all three haystacks before the storm: 70 seconds!', label: 'Haystack', coins: 45, points: SIDE.hay, radius: 3.4, seconds: 70 },
      { kind: 'kill', text: 'Beat three wild boars that are eating the grain.', label: 'Boars', coins: 15, type: 'boar', count: 3, place: SIDE.hay[0] },
    ],
    reward: { weapon: 'scythe', text: 'Harvest Scythe' },
  },
  {
    id: 'messenger', land: 'C', title: "Caesar's messenger", giver: 'cleo', giverName: 'Cleo', place: SIDE.cleo,
    intro: ['Salve! I am Cleo. Caesar sent a message to three watch towers, but his messenger twisted his ankle. It must reach them before sunset!', 'Run to the three signal posts around the city in 80 seconds. Then bandits will try to steal the answer, so be ready for a fight at the guard post.', 'Talk to me again when you are ready, and the clock starts.'],
    reminder: ['Three signal posts in 80 seconds, then the guard post. Talk to me and run. Sandals on!'],
    ready: ['The message arrived and the bandits went home with sore feet! Caesar will hear of this.', "Take the Centurion's Trident. It has three points. That is three times the poke."],
    thanks: ['You run like the wind! I am still out of breath, and I only watched.'],
    steps: [
      { kind: 'timed', text: 'Run to the three signal posts around the city: 80 seconds!', label: 'Signal post', coins: 40, points: SIDE.checkpoints, radius: 3.6, seconds: 80 },
      { kind: 'defend', text: 'Guard the answer at the guard post: beat two waves of bandits.', label: 'The guard post', coins: 20, type: 'bandit', count: 3, waves: 2, place: SIDE.forumGuard, radius: 9 },
    ],
    reward: { weapon: 'trident', text: "Centurion's Trident" },
  },
  {
    id: 'tournament', land: 'D', title: 'The tournament of knights', giver: 'dale', giverName: 'Dale', place: SIDE.dale,
    intro: ['Hear ye! I am Dale, master of the tournament. Today the best knight in the land is chosen, and the king needs a champion!', 'First, put up the three tournament banners around the town. Then enter the lists and beat three rounds of dark knights, two in every round!', 'Walk into each banner spot, then go to the lists.'],
    reminder: ['Three banners, then the lists: three rounds of two dark knights. Bring your biggest courage.'],
    ready: ['A champion! The crowd is on its feet and my hat is on the floor!', 'Take the Champion Halberd. It has an axe, a spike and a hook. It is basically all the weapons in one.'],
    thanks: ['Champion of Dragonhold! They are already writing songs. Not good ones. But songs.'],
    steps: [
      { kind: 'visit', text: 'Put up the three tournament banners.', label: 'Banner spot', coins: 15, points: SIDE.banners, radius: 3.2, start: 'Banner spots are marked round the town!' },
      { kind: 'defend', text: 'Enter the lists: beat three rounds of dark knights.', label: 'The lists', coins: 45, type: 'darkknight', count: 2, waves: 3, place: SIDE.lists, radius: 9 },
    ],
    reward: { weapon: 'halberd', text: 'Champion Halberd' },
  },
  {
    id: 'treasure', land: 'E', title: "Eduardo's treasure map", giver: 'eduardo', giverName: 'Eduardo', place: SIDE.eduardo,
    intro: ['Shh! I am Eduardo the map maker. I once drew a treasure map, then a seagull tore it into three pieces and flew away. A map with three holes is not much of a map!', 'Find the three pieces. Then the X marks the spot: three dig sites on the beach, and you only have 90 seconds before the tide comes in!', 'And be careful, pirates smell treasure from far away. They will come when you dig.'],
    reminder: ['Three map pieces, then three dig sites in 90 seconds, then the pirates. Sounds simple. It is not.'],
    ready: ["You found the treasure, and the pirates went home empty handed! My map was right! For once!", 'Take the Golden Cutlass. It was in the chest. I think it was a pirate sword once. Now it is a very shiny one.'],
    thanks: ['A treasure map that works! I will draw a bigger one next time. Maybe with an even bigger treasure.'],
    steps: [
      { kind: 'visit', text: 'Find the three pieces of the torn map.', label: 'Map piece', coins: 15, points: SIDE.mapPieces, radius: 3.2, start: 'Pieces of a torn map lie around the land!' },
      { kind: 'timed', text: 'Dig at the three X marks on the beach: 90 seconds!', label: 'X mark', coins: 25, points: SIDE.xMarks, radius: 3.6, seconds: 90 },
      { kind: 'defend', text: 'Defend the treasure: beat two waves of pirates.', label: 'The treasure', coins: 20, type: 'pirate', count: 2, waves: 2, place: SIDE.beachGuard, radius: 9 },
    ],
    reward: { weapon: 'golden_cutlass', text: 'Golden Cutlass' },
  },
  {
    id: 'alarm', land: 'Z', title: 'The bank alarm', giver: 'zane', giverName: 'Zane', place: SIDE.zane,
    intro: ['Help! I am Zane. The city bank alarm is going off, and three security cameras have frozen. A thief might be inside!', 'Reset all three cameras before the system locks down in 100 seconds. Then drones will try to stop you, beat four of them!', 'Talk to me when you are ready, and the clock starts.'],
    reminder: ['Three security cameras in 100 seconds, then four drones. Talk to me and run. Quickly, please. The alarm is very loud.'],
    ready: ['The cameras are back, the alarm is quiet, and the drones went to recharge! Great work.', 'Take the Laser Sword. It is not really a laser. It is a very fast torch. But it cuts like one.'],
    thanks: ['The city is quiet again. Well, as quiet as it gets. Thank you!'],
    steps: [
      { kind: 'timed', text: 'Reset the three security cameras: 100 seconds!', label: 'Camera', coins: 35, points: SIDE.cameras, radius: 3.6, seconds: 100 },
      { kind: 'kill', text: 'Beat four security drones.', label: 'Drones', coins: 25, type: 'drone', count: 4, place: SIDE.zane },
    ],
    reward: { weapon: 'laser_sword', text: 'Laser Sword' },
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
