import { SIDE } from '../world/sidePlaces';
import { PLACES_D } from '../world/zones';
import { BEAR_WOODS } from '../world/terrain';
import type { SideQuestDef, SideStep } from './sideQuest';

/** The four extra storylines (decisions 62 to 65). */
const BASE_QUESTS: SideQuestDef[] = [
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
    id: 'cub', land: 'A', title: 'The lost cub', giver: 'ando', giverName: 'Ando', place: SIDE.ando,
    intro: ['Shh, come closer. I am Ando. A little sabre cat cub wandered off from its mother, and the mother is very cross. With us. For no reason.', 'Follow its paw tracks in the valley, three of them. Then chase away the three sabre cats that circle around, and bring the cub to the cave.', 'Be careful. Even the small ones have big teeth.'],
    reminder: ['Three paw tracks, three sabre cats, then the cave. The cub is somewhere between all of that. Probably hungry.'],
    ready: ['The cub is home and its mother just purred at me! I did not know they could do that.', 'Take the Cub Club. It has a pink gem. The cub picked it. It says it is very strong. It is a cub, so I am not sure.'],
    thanks: ['The cub follows me around now. I am not allowed to leave. I am fine with that.'],
    steps: [
      { kind: 'visit', text: 'Follow the three paw tracks in the valley.', label: 'Paw track', coins: 15, points: SIDE.tracks, radius: 3.2, start: 'Little paw tracks lead through the valley!' },
      { kind: 'kill', text: 'Chase away three sabre cats.', label: 'Sabre cats', coins: 20, type: 'cat', count: 3, place: SIDE.tracks[0] },
      { kind: 'visit', text: 'Bring the cub to the cave.', label: 'The cave', coins: 25, points: [SIDE.cubSpot], radius: 4 },
    ],
    reward: { weapon: 'cub_club', text: 'Cub Club' },
  },
  {
    id: 'bridge', land: 'B', title: 'The broken bridge', giver: 'bela', giverName: 'Bela', place: SIDE.bela,
    intro: ['Oh no, oh no. I am Bela. The old bridge to the south fell into the river, and now nobody can bring wheat to market!', 'Find three strong logs at the edge of the Bear Woods. The bears there will not like it, so beat three of them. Then guard the bridge place while the builders work: two waves of bears!', 'It is a very big job. Thank you for helping.'],
    reminder: ['Three logs, three bears, then guard the bridge place: two waves of two bears. Bears like bridges, I think.'],
    ready: ['The bridge is back! The wheat is rolling to market and the goats are walking over it already.', 'Take the River Spear. It is long enough to reach the other side. I know, because I tried.'],
    thanks: ['Every time I cross the bridge I wave at it. It does not wave back. But it is a bridge.'],
    steps: [
      { kind: 'visit', text: 'Find three strong logs near the Bear Woods.', label: 'Log', coins: 15, points: SIDE.logs, radius: 3.4, start: 'Strong logs lie near the Bear Woods!' },
      { kind: 'kill', text: 'Beat three bears.', label: 'Bears', coins: 20, type: 'bear', count: 3, place: BEAR_WOODS },
      { kind: 'defend', text: 'Guard the bridge place: beat two waves of bears.', label: 'The bridge', coins: 25, type: 'bear', count: 2, waves: 2, place: SIDE.bridge, radius: 9 },
    ],
    reward: { weapon: 'river_spear', text: 'River Spear' },
  },
  {
    id: 'aqueduct', land: 'C', title: 'The leaking aqueduct', giver: 'cora', giverName: 'Cora', place: SIDE.cora,
    intro: ['Salve! I am Cora. The aqueduct is leaking and the whole forum smells like wet sandals. Three valves must be closed, fast!', 'Run to the three valves around the city in 70 seconds. Then wolves came to drink from the puddles: beat four of them. Last, show the inspector the dry pipe.', 'Talk to me again when you are ready, and the clock starts.'],
    reminder: ['Three valves in 70 seconds, four wolves, then the inspector. Talk to me and run!'],
    ready: ['Dry pipes, dry sandals, happy forum! The inspector even smiled. I did not know he could.', 'Take the Aqua Gladius. It is a sword. It is also a little bit wet. Please do not ask.'],
    thanks: ['Fresh water again. And no more wolves at the fountain. Thank you, brave runner!'],
    steps: [
      { kind: 'timed', text: 'Close the three valves round the city: 70 seconds!', label: 'Valve', coins: 25, points: SIDE.valves, radius: 3.6, seconds: 70 },
      { kind: 'kill', text: 'Beat four wolves.', label: 'Wolves', coins: 20, type: 'wolf', count: 4, place: SIDE.cora },
      { kind: 'visit', text: 'Show the inspector the dry pipe.', label: 'The inspector', coins: 15, points: [SIDE.inspector], radius: 4 },
    ],
    reward: { weapon: 'aqua_gladius', text: 'Aqua Gladius' },
  },
  {
    id: 'feast', land: 'D', title: 'The royal feast', giver: 'doris', giverName: 'Doris', place: SIDE.doris,
    intro: ['Help! I am Doris the baker. The king is hosting the biggest feast ever, tonight, and my pantry is EMPTY! Goblins stole my ingredients too.', 'Fetch flour, apples and honey from three places round the kingdom. Beat four goblins who are hiding my sugar. Then carry the cake to the castle gate in 50 seconds, before it gets cold.', 'Talk to me for the last part, and the clock starts.'],
    reminder: ['Flour, apples, honey, four goblins, then the cake to the castle gate in 50 seconds. Do not eat the cake.'],
    ready: ['The cake arrived and it was still warm! The king cried a little. Or it was the onions.', 'Take the Feast Ladle. It is a mace, a spoon and a hammer, all in one. Great for soup. Terrible for soup.'],
    thanks: ['Everyone is still talking about the cake. And the ladle. Mostly the cake.'],
    steps: [
      { kind: 'visit', text: 'Fetch flour, apples and honey.', label: 'Ingredient', coins: 15, points: SIDE.food, radius: 3.6, start: 'The ingredients wait at three places!' },
      { kind: 'kill', text: 'Beat four goblins who hide the sugar.', label: 'Goblins', coins: 20, type: 'goblin', count: 4, place: SIDE.food[0] },
      { kind: 'timed', text: 'Run the cake to the castle gate: 50 seconds!', label: 'Castle gate', coins: 25, points: [SIDE.castleGate], radius: 4, seconds: 50 },
    ],
    reward: { weapon: 'feast_ladle', text: 'Feast Ladle' },
  },
  {
    id: 'robodog', land: 'Z', title: "Zoe's robot dog", giver: 'zoe', giverName: 'Zoe', place: SIDE.zoe,
    intro: ['Psst. I am Zoe. My robot dog Zip ran off when a firework went bang. It beeps when it is scared. Beep beep. That is how I find it.', 'Follow three beeps round the city. Some small robots are chasing Zip, so beat three of them. Then guard the dog park while Zip comes home: two waves of small robots!', 'Please hurry. Zip is a very good boy.'],
    reminder: ['Three beeps, three small robots, then the dog park: two waves. Zip says beep. That means thank you.'],
    ready: ['Zip is home! He wagged his antenna and ate a battery. That means he is happy.', 'Take the Pink Zapper. Zip picked the colour. It zaps robots, and also tickles them.'],
    thanks: ['Zip never leaves my side now. He beeps at you every time you walk by. That is love.'],
    steps: [
      { kind: 'visit', text: 'Follow the three beeps round the city.', label: 'Beep', coins: 15, points: SIDE.beeps, radius: 3.6, start: 'Beep beep! Something is calling in the city!' },
      { kind: 'kill', text: 'Beat three small robots.', label: 'Small robots', coins: 20, type: 'smallrobot', count: 3, place: SIDE.beeps[0] },
      { kind: 'defend', text: 'Guard the dog park: beat two waves of small robots.', label: 'The dog park', coins: 25, type: 'smallrobot', count: 2, waves: 2, place: SIDE.dogPark, radius: 9 },
    ],
    reward: { weapon: 'pink_zapper', text: 'Pink Zapper' },
  },
  {
    id: 'bread', land: 'E', title: 'Bread for the sailors', giver: 'emilia', giverName: 'Emilia', place: SIDE.emilia,
    intro: ['Ah, hello! I am Emilia the baker. The ships leave soon and the sailors have no bread! Hard bread is the best ship food, and my oven made forty loaves.', 'Carry the bread to the three sailor posts at the harbour in 60 seconds, before it goes soft. Then beat three pirates who tried to steal the rest.', 'Talk to me again when you are ready, and the clock starts.'],
    reminder: ['Three sailor posts in 60 seconds, then three pirates. The bread is very hard. You can throw it at pirates. Not recommended.'],
    ready: ['The sailors are fed and the pirates left hungry! Which is a good start for any voyage.', "Take the Baker's Cutlass. It cuts bread. And pirates. Not at the same time."],
    thanks: ['My bread went all the way to the new world! Well, it went all the way there. Hard as ever.'],
    steps: [
      { kind: 'timed', text: 'Carry the bread to the three sailor posts: 60 seconds!', label: 'Sailor post', coins: 35, points: SIDE.posts, radius: 3.6, seconds: 60 },
      { kind: 'kill', text: 'Beat three pirates.', label: 'Pirates', coins: 25, type: 'pirate', count: 3, place: SIDE.posts[0] },
    ],
    reward: { weapon: 'baker_cutlass', text: "Baker's Cutlass" },
  },
  {
    id: 'parrot', land: 'E', title: "The parrot's feathers", giver: 'enzo', giverName: 'Enzo', place: SIDE.enzo,
    intro: ['Psst! I am Enzo. My parrot flew into the jungle and lost three of its best tail feathers. It will not talk to me until it gets them back. It just says: cracker.', 'Find the three feathers in the Palm Jungle. Then beat four giant crabs on the beach, they keep pinching my parrot. Last, guard the jungle edge while my parrot comes home: two waves of wolves.', 'It is a very proud parrot.'],
    reminder: ['Three feathers, four crabs, then the jungle edge: two waves of wolves. And a cracker, if you have one.'],
    ready: ['The parrot has its feathers and it said my name! Well. It said cracker. But it looked at me.', 'Take the Parrot Harpoon. It has a green gem the colour of the parrot. It is very proud of it. Do not tell it I said that.'],
    thanks: ['The parrot now says four words. One of them is thank you. The other three are all cracker.'],
    steps: [
      { kind: 'visit', text: 'Find the three tail feathers in the Palm Jungle.', label: 'Feather', coins: 15, points: SIDE.feathers, radius: 3.4, start: 'Colourful feathers lie in the jungle!' },
      { kind: 'kill', text: 'Beat four giant crabs.', label: 'Giant crabs', coins: 20, type: 'crab', count: 4, place: SIDE.feathers[0] },
      { kind: 'defend', text: 'Guard the jungle edge: beat two waves of wolves.', label: 'The jungle edge', coins: 25, type: 'wolf', count: 2, waves: 2, place: SIDE.parrotGuard, radius: 9 },
    ],
    reward: { weapon: 'parrot_harpoon', text: 'Parrot Harpoon' },
  },
  {
    id: 'cattle', land: 'F', title: 'The cattle drive', giver: 'fay', giverName: 'Fay', place: SIDE.fay,
    intro: ['Howdy! I am Fay the rancher. My cattle got out when somebody left three gates open, and they are heading for the desert!', 'Run to the three gates and shut them, you have 80 seconds. Then drive the herd into the corral: coyotes will try to snatch the calves, so beat two waves of coyotes at the corral!', 'Talk to me for the first part, and the clock starts.'],
    reminder: ['Three gates in 80 seconds, then two waves of coyotes at the corral. Cows are slow. Coyotes are not.'],
    ready: ['Every cow is home and not a single calf was lost! Not even the grumpy one.', 'Take the Lasso Whip. It cracks like thunder and the cows listen to it. Mostly. Sometimes.'],
    thanks: ['The herd follows my whistle now. And yours. They like you.'],
    steps: [
      { kind: 'timed', text: 'Shut the three open gates: 80 seconds!', label: 'Gate', coins: 30, points: SIDE.gates, radius: 3.6, seconds: 80 },
      { kind: 'defend', text: 'Guard the corral: beat two waves of coyotes.', label: 'The corral', coins: 30, type: 'coyote', count: 3, waves: 2, place: SIDE.corral, radius: 9 },
    ],
    reward: { weapon: 'lasso_whip', text: 'Lasso Whip' },
  },
  {
    id: 'lostmine', land: 'F', title: 'The lost gold', giver: 'floyd', giverName: 'Floyd', place: SIDE.floyd,
    intro: ['Psst, partner. I am Floyd. Years ago I hid my gold in the old mine and I forgot where I put the lanterns I need to find it again!', 'Find my three old lanterns near the mine. Rattlesnakes sleep in the sand there, beat four of them. Then guard the mine post while I dig: two waves of outlaws will try to steal the gold!', 'It is a lot, I know. Thank you.'],
    reminder: ['Three lanterns, four rattlesnakes, then guard the mine post: two waves of outlaws. And do not wake the bats.'],
    ready: ['I found my gold and the outlaws did not! I will not tell you how much. It is a secret. A big one.', "Take the Miner's Pick. It cuts rock, gold and outlaws. Not in that order."],
    thanks: ['I hid the gold again. Somewhere new. I wrote it down. Then I lost the note.'],
    steps: [
      { kind: 'visit', text: "Find Floyd's three old lanterns near the mine.", label: 'Lantern', coins: 15, points: SIDE.lanterns, radius: 3.4, start: 'Old lanterns lie in the sand round the mine!' },
      { kind: 'kill', text: 'Beat four rattlesnakes.', label: 'Rattlesnakes', coins: 20, type: 'snake', count: 4, place: SIDE.lanterns[0] },
      { kind: 'defend', text: 'Guard the mine post: beat two waves of outlaws.', label: 'The mine post', coins: 25, type: 'outlaw', count: 2, waves: 2, place: SIDE.minePost, radius: 9 },
    ],
    reward: { weapon: 'miner_pick', text: "Miner's Pick" },
  },
  {
    id: 'robbery', land: 'F', title: 'The train robbery', giver: 'flora', giverName: 'Flora', place: SIDE.flora,
    intro: ['Help! I am Flora. The outlaws are going to rob the Gold Rush Express! They broke three signal lamps by the tracks so the train cannot see them!', 'Run to the three signals and fix them, you have 90 seconds. Then hold the tracks: three waves of outlaws are coming for the train!', 'Talk to me again for the first part, and the clock starts.'],
    reminder: ['Three signals in 90 seconds, then hold the tracks: three waves of outlaws. And mind the train. It does not stop for anybody.'],
    ready: ['The train is safe and the gold is still on board! You saved the whole Gold Rush Express!', 'Take the Railroad Spear. It is a long spike from the very first rail. It is heavy. And very proud.'],
    thanks: ['The Express whistles whenever you walk by. Listen closely. It is saying thank you.'],
    steps: [
      { kind: 'timed', text: 'Fix the three signal lamps by the tracks: 90 seconds!', label: 'Signal', coins: 25, points: SIDE.signals, radius: 3.6, seconds: 90 },
      { kind: 'defend', text: 'Hold the tracks: beat three waves of outlaws.', label: 'The tracks', coins: 35, type: 'outlaw', count: 2, waves: 3, place: SIDE.trainGuard, radius: 9 },
    ],
    reward: { weapon: 'rail_spear', text: 'Railroad Spear' },
  },
  {
    id: 'garden', land: 'G', title: 'The vineyard gates', giver: 'gabrielle', giverName: 'Gabrielle', place: SIDE.gail,
    intro: ['Bonjour! I am Gabrielle the winemaker. Somebody left three vineyard gates open and the sheep are walking in!', 'Run to the three gates and close them, you have 80 seconds. Then guard the vineyard: black crows love grapes, so beat two waves of them!', 'Talk to me again for the first part, and be quick!'],
    reminder: ['Three gates in 80 seconds, then two waves of crows at the vineyard. Crows are small. Grapes are smaller.'],
    ready: ['Every grape is safe and not one was pecked! Not even the grumpy one.', 'Take the Golden Baguette. It is crusty, long and very proud. You can hit things with it. Please do not eat it afterwards.'],
    thanks: ['My grapes grow bigger every day. They say merci. In grape.'],
    steps: [
      { kind: 'timed', text: 'Close the three open vineyard gates: 80 seconds!', label: 'Gate', coins: 30, points: SIDE.vents, radius: 3.6, seconds: 80 },
      { kind: 'defend', text: 'Guard the vineyard: beat two waves of crows.', label: 'The vineyard', coins: 30, type: 'crow', count: 3, waves: 2, place: SIDE.gardenGuard, radius: 9 },
    ],
    reward: { weapon: 'baguette', text: 'Golden Baguette' },
  },
  {
    id: 'stargazer', land: 'G', title: 'The lost paintbrushes', giver: 'gerard', giverName: 'Gerard', place: SIDE.gordo,
    intro: ['Psst, friend. I am Gerard the painter. I lost my three best brushes near the windmill and I cannot finish my picture of Napoleon. Only his nose.', 'Find my three brushes on Windmill Hill. Wolfhounds wander around there, beat four of them. Then guard the windmill while I paint: two waves of grenadiers will try to spoil the view!', 'Talk to me again and I will tell you where to start.'],
    reminder: ['Three brushes, four wolfhounds, then guard the windmill: two waves of grenadiers. And do not step on the paint.'],
    ready: ['My picture is finished! The emperor looks very brave. A little short. But very brave.', 'Take the Musketoon. It is short, loud and a little bit smoky. It is also very pretty.'],
    thanks: ['I am painting your picture next. Please stand still. Not that still.'],
    steps: [
      { kind: 'visit', text: "Find Gerard's three paintbrushes on Windmill Hill.", label: 'Brush', coins: 15, points: SIDE.lenses, radius: 3.4, start: 'Shiny paintbrushes lie in the grass round the windmill!' },
      { kind: 'kill', text: 'Beat four wolfhounds.', label: 'Wolfhounds', coins: 20, type: 'hound', count: 4, place: SIDE.lenses[0] },
      { kind: 'defend', text: 'Guard the windmill: beat two waves of grenadiers.', label: 'The windmill', coins: 25, type: 'grenadier', count: 2, waves: 2, place: SIDE.obsPost, radius: 9 },
    ],
    reward: { weapon: 'musketoon', text: 'Musketoon' },
  },
  {
    id: 'beacons', land: 'G', title: 'The signal fires', giver: 'gilda', giverName: 'Gilda', place: SIDE.gilda,
    intro: ['Help! I am Gilda. The enemy grenadiers want to put out our signal fires! Without them the balloon cannot see the battery!', 'Run to the three fires and light them, you have 90 seconds. Then hold the battery: three waves of grenadiers are coming for the cannons!', 'Talk to me again for the first part, and run!'],
    reminder: ['Three fires in 90 seconds, then hold the battery: three waves of grenadiers. And mind the cannons. They are loud.'],
    ready: ['The balloon sees every fire and the battery is safe! You saved the whole army!', 'Take the Cavalry Lance. It is a long spike from the very first charge. It is heavy. And very proud.'],
    thanks: ['The balloon waves whenever you walk by. Look closely. It is saying merci.'],
    steps: [
      { kind: 'timed', text: 'Light the three signal fires: 90 seconds!', label: 'Fire', coins: 25, points: SIDE.beacons, radius: 3.6, seconds: 90 },
      { kind: 'defend', text: 'Hold the battery: beat three waves of grenadiers.', label: 'The battery', coins: 35, type: 'grenadier', count: 2, waves: 3, place: SIDE.padGuard, radius: 9 },
    ],
    reward: { weapon: 'lance', text: 'Cavalry Lance' },
  },
  {
    id: 'isle_skull', land: 'E', title: 'The chest of Skull Rock', giver: 'erik', giverName: 'Erik', place: SIDE.erik,
    intro: ['Ahoy, sailor! I am Erik of Skull Rock. Pirates stole my chest and buried it right here on my own island. Rude!', 'Find the chest by the palms, then sink three pirate ships so they leave me alone. Talk to me again to begin!'],
    reminder: ['The chest is near the palms. Then three pirate ships. Use your cannons!'],
    ready: ['My chest is back and the pirates are gone! You are a hero of the sea.', 'Take the Skull Cutlass. It is a pirate sword. It used to be mine.'],
    thanks: ['The island is quiet. I can hear the waves again. Thank you!'],
    steps: [
      { kind: 'visit', text: 'Find the chest by the palms on Skull Rock.', label: 'The chest', coins: 15, points: [SIDE.chest], radius: 3.6, start: 'The chest glows gold!' },
      { kind: 'kill', text: 'Sink three pirate ships. Sail your ship (key H near the sea) and fire your cannon!', label: 'Pirate ships', coins: 45, type: 'pirateship', count: 3, place: SIDE.erik },
    ],
    reward: { weapon: 'skull_cutlass', text: 'Skull Cutlass' },
  },
  {
    id: 'isle_serpent', land: 'E', title: 'The sea serpent', giver: 'edda', giverName: 'Edda', place: SIDE.edda,
    intro: ['Hello! I am Edda. A sea serpent lives round this island. It ate my fishing boat. Twice!', 'Collect two magic shells on the beach. They glow. Then beat the sea serpent, or any other sea monster. Talk to me again to begin!'],
    reminder: ['Two shells on the beach, then a sea monster. Be careful: they bite hard!'],
    ready: ['The sea is calm! The fish are back. I could kiss you. Please do not tell the serpent.', 'Take the Serpent Fang. It is a tooth of a sea serpent, made into a blade.'],
    thanks: ['I caught a fish today. A small one. It is the best day of my life.'],
    steps: [
      { kind: 'visit', text: 'Find two magic shells on the beach of Serpent Isle.', label: 'Magic shell', coins: 20, points: SIDE.shells, radius: 3.6, start: 'The shells glow on the beach!' },
      { kind: 'kill', text: 'Beat a sea monster! Sail out and fire your cannons.', label: 'Sea monster', coins: 40, type: 'seamonster', count: 1, place: SIDE.edda },
    ],
    reward: { weapon: 'serpent_fang', text: 'Serpent Fang' },
  },
  {
    id: 'isle_kraken', land: 'E', title: 'The Kraken of the reef', giver: 'egon', giverName: 'Egon', place: SIDE.egon,
    intro: ['Egon. Of Kraken Reef. I watch the Kraken every day. It watches me too. We are not friends.', 'Find the old cannon cache behind the palms. Then sink two pirate ships and beat the Kraken. A real one! You will need a strong ship. Talk to me again to begin.'],
    reminder: ['The cache, two pirate ships, then the Kraken. Upgrade your ship first! Percy in the Land of P can help.'],
    ready: ['You beat the Kraken?! I must sit down. Nobody believes me. I must tell everyone.', 'Take the Reef Trident. It is the best thing on the sea.'],
    thanks: ['The reef is quiet. Too quiet. I miss the Kraken a little.'],
    steps: [
      { kind: 'visit', text: 'Find the old cannon cache on Kraken Reef.', label: 'Cannon cache', coins: 10, points: [SIDE.cache], radius: 3.6, start: 'The cache glows gold!' },
      { kind: 'kill', text: 'Sink two pirate ships.', label: 'Pirate ships', coins: 20, type: 'pirateship', count: 2, place: SIDE.egon },
      { kind: 'kill', text: 'Beat the Kraken!', label: 'Kraken', coins: 30, type: 'seamonster', count: 1, place: SIDE.egon },
    ],
    reward: { weapon: 'reef_trident', text: 'Reef Trident' },
  },
  {
    id: 'isle_fires', land: 'E', title: 'The signal fires of Skull Rock', giver: 'edmund', giverName: 'Edmund', place: SIDE.edmund,
    intro: ['Edmund here. The pirates put out my three signal fires, and now the ships crash into the rock. Very rude. Very loud.', 'Run to the three fire pits and light them in 40 seconds. Then sink four pirate ships, so they cannot do it again. Talk to me again and the clock starts!'],
    reminder: ['Three fires in 40 seconds, then four pirate ships. The fires burn quick!'],
    ready: ['The fires burn bright and the pirates are gone! The ships will find the rock again. Gently, I hope.', 'Take the Ember Cutlass. It was made in the fire. It is still a little warm.'],
    thanks: ['I can see the fires from my bed. It is the best view in the world.'],
    steps: [
      { kind: 'timed', text: 'Run to the three fire pits on Skull Rock: 40 seconds!', label: 'Fire pit', coins: 25, points: SIDE.fires, radius: 3.6, seconds: 40 },
      { kind: 'kill', text: 'Sink four pirate ships.', label: 'Pirate ships', coins: 35, type: 'pirateship', count: 4, place: SIDE.edmund },
    ],
    reward: { weapon: 'ember_cutlass', text: 'Ember Cutlass' },
  },
  {
    id: 'isle_shells', land: 'E', title: 'The singing shells', giver: 'elsa', giverName: 'Elsa', place: SIDE.elsa,
    intro: ['Elsa here! My three singing shells rolled all over Serpent Isle, and the sea serpents are jealous of the song.', 'Find the three shells, then beat two sea monsters so the shells can sing in peace. Talk to me again to begin!'],
    reminder: ['Three shells, then two sea monsters. They are noisy, both of them.'],
    ready: ['The shells are singing again, and for the first time in a year, nobody is screaming. Lovely!', 'Take the Siren Blade. It sings a little when you swing it. You will get used to it.'],
    thanks: ['The shells sing a new song every day. Today it is about you.'],
    steps: [
      { kind: 'visit', text: 'Find the three singing shells on Serpent Isle.', label: 'Singing shell', coins: 25, points: SIDE.singers, radius: 3.6, start: 'The shells glow and sing!' },
      { kind: 'kill', text: 'Beat two sea monsters.', label: 'Sea monsters', coins: 35, type: 'seamonster', count: 2, place: SIDE.elsa },
    ],
    reward: { weapon: 'siren_blade', text: 'Siren Blade' },
  },
  {
    id: 'isle_anchor', land: 'E', title: 'The anchor of the Kraken', giver: 'eli', giverName: 'Eli', place: SIDE.eli,
    intro: ['Eli. Of Kraken Reef. The Kraken took my anchor. It is holding it as a toy, I think.', 'Find the two old anchors on the reef, sink three pirate ships that hide there, and then beat the Kraken to get mine back. Talk to me again to begin.'],
    reminder: ['Two anchors, three pirate ships, then a sea monster. Bring a strong ship!'],
    ready: ['My anchor is back! The Kraken looked sad. I gave it a very small anchor of its own.', 'Take the Anchor Hammer. It is very heavy. It is very good.'],
    thanks: ['I sleep like a baby now. With a very good anchor.'],
    steps: [
      { kind: 'visit', text: 'Find the two old anchors on Kraken Reef.', label: 'Old anchor', coins: 10, points: SIDE.anchors, radius: 3.6, start: 'The anchors glow on the reef!' },
      { kind: 'kill', text: 'Sink three pirate ships.', label: 'Pirate ships', coins: 20, type: 'pirateship', count: 3, place: SIDE.eli },
      { kind: 'kill', text: 'Beat a sea monster!', label: 'Sea monster', coins: 30, type: 'seamonster', count: 1, place: SIDE.eli },
    ],
    reward: { weapon: 'anchor_hammer', text: 'Anchor Hammer' },
  },
  {
    id: 'isle_captain', land: 'E', title: 'Captain of the islands', giver: 'esme', giverName: 'Esme', place: SIDE.esme,
    intro: ['I am Esme, captain of the islands. To be a captain you must visit all three of my islands: Skull Rock, Serpent Isle and Kraken Reef.', 'Sail to the three flags, one on each island. Then show you are the boss of the sea: beat two sea monsters and sink six pirate ships. Talk to me again to begin!'],
    reminder: ['Three flags on three islands, two sea monsters, six pirate ships. A captain never complains.'],
    ready: ['You did it! Captain of the islands! I have been waiting for someone to take the job.', 'Take the Captain Cutlass. It is the best sword on the sea. Wear it well.'],
    thanks: ['Captain! Good morning, captain! Good night, captain! I could do this all day.'],
    steps: [
      { kind: 'visit', text: 'Visit the flag on each of the three islands: Skull Rock, Serpent Isle and Kraken Reef.', label: 'Island flag', coins: 20, points: SIDE.captainSpots, radius: 3.6, start: 'The flags glow on the islands!' },
      { kind: 'kill', text: 'Beat two sea monsters.', label: 'Sea monsters', coins: 20, type: 'seamonster', count: 2, place: SIDE.esme },
      { kind: 'kill', text: 'Sink six pirate ships.', label: 'Pirate ships', coins: 20, type: 'pirateship', count: 6, place: SIDE.esme },
    ],
    reward: { weapon: 'captain_cutlass', text: 'Captain Cutlass' },
  },
  {
    id: 'pirate', land: 'P', title: "Blackbeard's treasure", giver: 'pip', giverName: 'Pip', place: SIDE.pip,
    intro: ['Ahoy, sailor! You sailed all the way to the Land of P. Brave! I am Captain Pip, but everybody says Pip.', 'Blackbeard the pirate king hid a great treasure, and he guards the map. The map is torn in three pieces, hidden on the island!', 'Find the three map pieces. Then beat his pirates, sink three pirate ships at sea, hold the pier, and beat Blackbeard in the Skull Fortress! Talk to me again and we begin!'],
    reminder: ['Three map pieces, six pirates, three sunk ships, hold the pier, two sea monsters, eight camp pirates, then Blackbeard. Arrr, one thing at a time!'],
    ready: ['Blackbeard is beaten and the treasure is ours! The whole island is cheering. Even the parrot.', 'Take the Kraken Slayer. It is a blade made from a real kraken tentacle bone. It is cold. And very proud.', 'And take the letter P! Wear it and your cannons fire out of both sides at once. A real pirate broadside!'],
    thanks: ['The parrot still says your name. Squawk! Squawk! He cannot stop.'],
    steps: [
      { kind: 'visit', text: 'Find the three pieces of the treasure map on the island.', label: 'Map piece', coins: 20, points: SIDE.maps, radius: 3.6, start: 'The map pieces glow gold on the island!' },
      { kind: 'kill', text: 'Beat six pirates on the island.', label: 'Pirates', coins: 25, type: 'pirate', count: 6, place: SIDE.maps[1] },
      { kind: 'kill', text: 'Sink three pirate ships at sea. Sail your ship (key H at the pier) and fire your cannon!', label: 'Pirate ships', coins: 40, type: 'pirateship', count: 3, place: SIDE.seaPost },
      { kind: 'defend', text: 'Hold the pier: beat three waves of pirates.', label: 'The pier', coins: 40, type: 'pirate', count: 2, waves: 3, place: SIDE.pierPost, radius: 9 },
      { kind: 'kill', text: 'Beat two sea monsters that guard the cove. Sail out and fire your cannons!', label: 'Sea monsters', coins: 40, type: 'seamonster', count: 2, place: SIDE.seaPost },
      { kind: 'kill', text: "Beat eight of Blackbeard's pirates at the camp.", label: 'Camp pirates', coins: 30, type: 'pirate', count: 8, place: SIDE.maps[1] },
      { kind: 'boss', text: 'Beat Blackbeard in the Skull Fortress!', label: 'Blackbeard', coins: 100, type: 'blackbeard', place: SIDE.fort },
    ],
    reward: { weapon: 'kraken_blade', text: 'Kraken Slayer and the letter P', letter: 'P' },
  },
  {
    id: 'p_parrot', land: 'P', title: "Polly's golden feathers", giver: 'polly', giverName: 'Polly', place: SIDE.polly,
    intro: ['Squawk! I am Polly. My cousin, the golden parrot, lost three golden feathers. The wild pirates picked them up!', 'Find the three golden feathers on the island, then beat five pirates to be sure they leave my cousin alone. Squawk! Talk to me again to begin!'],
    reminder: ['Three golden feathers, then five pirates. Squawk! Squawk! You can do it!'],
    ready: ['My cousin has his feathers back! He is so happy he is flying in circles.', 'Take the Parrot Sabre. It has a golden feather on the handle. Very fashionable.'],
    thanks: ['Squawk! Pretty sailor! Squawk!'],
    steps: [
      { kind: 'visit', text: 'Find three golden feathers on the island.', label: 'Golden feather', coins: 20, points: SIDE.goldFeathers, radius: 3.6, start: 'The golden feathers glow on the island!' },
      { kind: 'kill', text: 'Beat five pirates.', label: 'Pirates', coins: 40, type: 'pirate', count: 5, place: SIDE.polly },
    ],
    reward: { weapon: 'parrot_sabre', text: 'Parrot Sabre' },
  },
  {
    id: 'p_ghost', land: 'P', title: 'The ghost ship', giver: 'percy', giverName: 'Percy', place: SIDE.percy,
    intro: ['Percy the shipwright here. At night a ghost ship sails past the pier. I know, I know. It is only pirate ships in the fog. Probably.', 'Sink three pirate ships and one sea monster, and the sea will be quiet again. Take your own ship from the pier! Talk to me again to begin.'],
    reminder: ['Three pirate ships and one sea monster. Upgrade your ship first, it helps!'],
    ready: ['The fog is gone and the sea is quiet. Maybe it was a ghost. Maybe not. You were brave!', 'Take the Ghost Blade. It is made from the planks of a wrecked ship. It is a little bit cold.'],
    thanks: ['The sea is quiet tonight. I miss the ghost a little.'],
    steps: [
      { kind: 'kill', text: 'Sink three pirate ships. Sail your ship from the pier (key H) and fire your cannon!', label: 'Pirate ships', coins: 25, type: 'pirateship', count: 3, place: SIDE.ghostPost },
      { kind: 'kill', text: 'Beat a sea monster!', label: 'Sea monster', coins: 35, type: 'seamonster', count: 1, place: SIDE.ghostPost },
    ],
    reward: { weapon: 'ghost_blade', text: 'Ghost Blade' },
  },
  {
    id: 'p_pearls', land: 'P', title: "Pearl's pearls", giver: 'pearl', giverName: 'Pearl', place: SIDE.pearl,
    intro: ['Hello, I am Pearl! I keep my pearls in a chest, and the chest broke. The pearls rolled all over the beach and the tide is coming!', 'Run to all three pearls in 70 seconds, before the waves take them. Then hold the beach: pirates always come for pearls. Talk to me again and the clock starts!'],
    reminder: ['Three pearls in 70 seconds, then two waves of pirates. Hurry, hurry!'],
    ready: ['All my pearls are safe, and the pirates went home with wet feet! Thank you so much!', 'Take the Pearl Rapier. It is a thin, shiny sword. It is the best one on the island.'],
    thanks: ['I counted my pearls twice. All there. You are wonderful!'],
    steps: [
      { kind: 'timed', text: 'Run to all three pearls before the tide: 70 seconds!', label: 'Pearl', coins: 30, points: SIDE.pearls, radius: 3.6, seconds: 70 },
      { kind: 'defend', text: 'Hold the beach: beat two waves of pirates.', label: 'The beach', coins: 30, type: 'pirate', count: 2, waves: 2, place: SIDE.pearlGuard, radius: 9 },
    ],
    reward: { weapon: 'pearl_rapier', text: 'Pearl Rapier' },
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

/**
 * Longer storylines: every extra story that has a fight gets one more chapter at the end ("The trouble is not over!"):
 * more of the same enemies, for more coins. (The stories with their own hand-made chapters are left as they are.)
 */
const HAND_MADE = new Set(['mammoth', 'bull', 'race', 'train', 'treasure', 'sword', 'harvest', 'watch', 'pirate']);
function longer(d: SideQuestDef): SideQuestDef {
  if (HAND_MADE.has(d.id)) return d;
  const fight = d.steps.find((s) => (s.kind === 'kill' || s.kind === 'defend') && s.type);
  if (!fight || !fight.type) return d;
  const count = Math.max(4, (fight.count ?? 3) + 2);
  const more: SideStep = { kind: 'kill', text: `The trouble is not over! Beat ${count} more ${fight.label.toLowerCase()}.`, label: `More ${fight.label.toLowerCase()}`, coins: 20, type: fight.type, count, place: fight.place ?? d.place };
  return { ...d, reminder: [...d.reminder, 'And then there is one more chapter: the trouble is not over yet!'], steps: [...d.steps, more] };
}
export const SIDE_QUESTS: SideQuestDef[] = BASE_QUESTS.map(longer);
