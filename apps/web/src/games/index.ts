import type { GameModule } from './shell/types.ts';
export type Controls = readonly (readonly [string, string])[];
export type GameEntry = { load: () => Promise<{ default: GameModule }>; keys: Controls; touch: Controls };
export const games: Record<string, GameEntry> = {
  'emd-theft-auto': {
    load: () => import('./emd-theft-auto/index.ts'),
    keys: [['W A S D', 'Walk and drive'], ['Mouse', 'Look. Left button fires, right button aims'], ['Shift', 'Run'], ['Space', 'Jump, handbrake in a car'], ['E', 'Get in or out, start a job'], ['R, X', 'Reload, change gun'], ['Q', "Tara's slow time"], ['Tab, M', 'Change character, big map'], ['Enter', 'Next line of a talk'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to walk or steer'], ['Right side', 'Drag to look'], ['Fire', 'Hold to fire'], ['Go, Brake', 'Drive'], ['Use', 'Get in or out, start a job'], ['Menu', 'Pause']],
  },
  'highway-hungama': {
    load: () => import('./highway-hungama/index.ts'),
    keys: [['W, S', 'Go and brake'], ['A, D', 'Steer'], ['J', 'Punch, or swing what you hold'], ['K', 'Kick. Near the edge it throws them off'], ['L', 'Duck under a fist'], ['Space', 'Horn. Slow traffic moves over'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to steer'], ['Punch, Kick', 'Hit the rider beside you'], ['Duck', 'Hold when an arm goes up'], ['Horn', 'Slow traffic moves over'], ['Brake', 'Slow down. The bike goes by itself'], ['Menu', 'Pause']],
  },
  'potka-panic': {
    load: () => import('./potka-panic/index.ts'),
    keys: [['W A S D', 'Run'], ['Space', 'Lay a cracker'], ['Walk into a cracker', 'Kick it, once you have the football'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to run'], ['Cracker', 'Lay a cracker'], ['Walk into a cracker', 'Kick it, once you have the football'], ['Menu', 'Pause']],
  },
  'goli-runner': {
    load: () => import('./goli-runner/index.ts'),
    keys: [['A D or arrows', 'Change lanes'], ['W or Space', 'Jump'], ['S', 'Slide, or come down faster'], ['Esc', 'Pause']],
    touch: [['Flick left or right', 'Change lanes'], ['Flick up', 'Jump'], ['Flick down', 'Slide, or come down faster'], ['Menu', 'Pause']],
  },
  blockwright: {
    load: () => import('./blockwright/index.ts'),
    keys: [['W A S D', 'Walk'], ['Mouse', 'Look'], ['Left click', 'Place a block'], ['Right click', 'Remove a block'], ['Space', 'Jump, or rise while flying'], ['Shift', 'Sink while flying'], ['F', 'Fly on or off'], ['Q', 'Pick the block you look at'], ['1 to 9, wheel', 'Choose a block'], ['E', 'All blocks'], ['O', 'Open or close a door'], ['Z', 'Undo'], ['T', 'Change the hour'], ['M', 'Island menu'], ['G', 'Save now'], ['C', 'Save a picture'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to walk'], ['Right side', 'Drag to look'], ['Place, Remove', 'Hold to repeat'], ['Up, Down', 'Jump, or move while flying'], ['Fly', 'Fly on or off'], ['Blocks', 'Choose from all blocks'], ['Island', 'Island menu'], ['Menu', 'Pause']],
  },
  'cube-friends': {
    load: () => import('./cube-friends/index.ts'),
    keys: [['W A S D', 'Run'], ['Space', 'Jump'], ['Shift', 'Dive forward'], ['Mouse drag, Q and E', 'Turn the camera'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to run'], ['Right side', 'Drag to turn the camera'], ['Jump', 'Jump'], ['Dive', 'Dive forward'], ['Menu', 'Pause']],
  },
  'checkpoint-city': {
    load: () => import('./checkpoint-city/index.ts'),
    keys: [['W, S', 'Go, brake and reverse'], ['A, D', 'Steer'], ['Space', 'Handbrake, or jump on foot'], ['E', 'Get in and get out'], ['H', 'Horn'], ['R', 'Put the vehicle back on the road'], ['X', 'Give up the job, or end the day'], ['Mouse drag', 'Look around'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to steer or walk'], ['Go, Brake', 'Drive'], ['Drift', 'Slide around a corner'], ['Use', 'Get in and get out'], ['Reset', 'Back on the road'], ['Give up', 'Give up the job, or end the day'], ['Right side', 'Drag to look'], ['Menu', 'Pause']],
  },
  'monsoon-nitro': {
    load: () => import('./monsoon-nitro/index.ts'),
    keys: [['W, S', 'Go and brake'], ['A, D', 'Steer'], ['Shift', 'Hold in a corner to drift'], ['Space', 'Nitro'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to steer'], ['Drift', 'Hold in a corner'], ['Nitro', 'Hold for speed'], ['Brake', 'Slow down. The car goes by itself'], ['Menu', 'Pause']],
  },
  'rooftop-kings': {
    load: () => import('./rooftop-kings/index.ts'),
    keys: [['A D', 'Walk. Away from the other fighter also guards'], ['W, S', 'Jump and crouch'], ['J', 'Punch. Press again to chain'], ['K', 'Kick. Forward and K up close throws'], ['L', 'Special. Forward or down with L gives two more'], ['I', 'Super, when the blue bar is full'], ['O', 'Guard'], ['U', 'Roll through'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to walk, jump and crouch'], ['Punch, Kick', 'Tap again to chain'], ['Special', 'Push forward or down for two more'], ['Super', 'When the blue bar is full'], ['Guard, Roll', 'Stop a blow, or roll past it'], ['Menu', 'Pause']],
  },
  'rickshaw-raptors': {
    load: () => import('./rickshaw-raptors/index.ts'),
    keys: [['W A S D', 'Walk'], ['Shift', 'Run. Hit while running for a flying kick'], ['J', 'Hit, pick up, use what you hold'], ['K, Space', 'Jump. J in the air kicks'], ['L', 'Power: knocks everyone back, costs a little health'], ['In the car', 'J fires, K jumps, L boosts'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to walk. Drag far to run'], ['Hit', 'Hit, pick up, use what you hold'], ['Jump', 'Jump. Hit in the air kicks'], ['Power', 'Knocks everyone back, costs a little health'], ['Menu', 'Pause']],
  },
  'steel-delta': {
    load: () => import('./steel-delta/index.ts'),
    keys: [['W A S D', 'Walk'], ['Mouse', 'Look. Left button fires, right button aims'], ['Shift', 'Run'], ['Space, C', 'Jump, duck. C while running slides'], ['R, Q', 'Reload, change gun'], ['G, V', 'Grenade, quick hit'], ['E', 'Use, take a gun from the ground'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to walk. Drag far to run'], ['Right side', 'Drag to look'], ['Fire', 'Hold to fire, slide to aim'], ['Aim, Duck', 'Tap to switch on and off'], ['Use', 'Hold at a computer, tap to take a gun'], ['Menu', 'Pause']],
  },
  'last-island': {
    load: () => import('./last-island/index.ts'),
    keys: [['Space', 'Leave the plane, open the parachute, jump'], ['W A S D', 'Walk. Shift runs'], ['Mouse', 'Look. Left button fires, right button aims'], ['R, Q', 'Reload, change gun'], ['H', 'Use medicine'], ['T', 'Put up a bamboo wall'], ['G, C', 'Grenade, duck'], ['E', 'Swap your gun, get in or out of a car'], ['M, B', 'Open the map, go home when the task is done'], ['Esc', 'Pause']],
    touch: [['Left side', 'Drag to walk. Drag far to run'], ['Right side', 'Drag to look'], ['Jump', 'Leave the plane, open the parachute, jump'], ['Fire', 'Hold to fire, slide to aim'], ['Aim, Duck', 'Tap to switch on and off'], ['Take', 'Swap your gun, get in or out of a car'], ['Heal, Wall', 'Use medicine, put up a bamboo wall'], ['Menu', 'Pause']],
  },
  'bamboo-fort': {
    load: () => import('./bamboo-fort/index.ts'),
    keys: [['Click', 'Choose a building, collect goods, send soldiers'], ['Drag', 'Move the view'], ['Wheel', 'Come closer or go back'], ['W A S D', 'Move the view with keys'], ['1 to 7', 'Press the buttons at the bottom'], ['X', 'Send one or five soldiers at once'], ['Esc', 'Pause']],
    touch: [['Tap', 'Choose a building, collect goods, send soldiers'], ['Drag', 'Move the view'], ['Two fingers', 'Come closer or go back'], ['Menu', 'Pause']],
  },
  'golden-paddy': {
    load: () => import('./golden-paddy/index.ts'),
    keys: [['Swipe', 'Harvest ripe fields. With a seed chosen, plant empty ones'], ['Click', 'Choose a building, an animal yard or the order board'], ['Drag the grass', 'Move the view'], ['Wheel', 'Come closer or go back'], ['1 to 7', 'Choose a seed'], ['H', 'Harvest everything ripe'], ['O, B, C', 'Orders, barn, chapter'], ['Esc', 'Pause']],
    touch: [['Swipe', 'Harvest ripe fields. With a seed chosen, plant empty ones'], ['Tap', 'Choose a building, an animal yard or the order board'], ['Drag the grass', 'Move the view'], ['Two fingers', 'Come closer or go back'], ['Menu', 'Pause']],
  },
};
