// Which body areas each pose works (stretches or strengthens). Used by the body map, the pose page and the generator.
export const AREAS = {
  neck: { he: 'צוואר', ic: '🦒' }, shoulders: { he: 'כתפיים', ic: '🙆‍♀️' }, arms: { he: 'זרועות', ic: '💪' }, chest: { he: 'חזה', ic: '💗' },
  upper: { he: 'גב עליון', ic: '🪽' }, lower: { he: 'גב תחתון', ic: '🌿' }, core: { he: 'בטן', ic: '🔥' }, sides: { he: 'מותניים', ic: '🌙' },
  hipflex: { he: 'מכופפי ירך', ic: '🦋' }, glutes: { he: 'ישבן', ic: '🍑' }, inner: { he: 'ירך פנימית', ic: '🌸' },
  quads: { he: 'ירך קדמית', ic: '🦵' }, hams: { he: 'ירך אחורית', ic: '🧘‍♀️' }, calves: { he: 'שוקיים וקרסוליים', ic: '🦶' },
};
const M = {
  mountain: 'core calves', upsalute: 'shoulders sides arms', fold: 'hams lower calves', halflift: 'hams upper lower',
  plank: 'core arms shoulders', kneeplank: 'core arms shoulders', chaturanga: 'arms chest core shoulders', forearmplank: 'core shoulders',
  dolphin: 'shoulders hams upper', headstand: 'core shoulders neck', updog: 'chest lower arms hipflex', downdog: 'hams calves shoulders arms',
  threeleg: 'hams glutes shoulders hipflex', child: 'lower glutes shoulders', cat: 'upper lower neck', cow: 'chest lower neck',
  table: 'core arms', birddog: 'core glutes lower', threadneedle: 'upper shoulders neck', cobra: 'lower chest', sphinx: 'lower chest',
  puppy: 'shoulders chest upper', locust: 'lower upper glutes hams', bow: 'chest quads hipflex lower',
  w1: 'quads hipflex glutes shoulders', humble: 'shoulders chest hipflex quads', highlunge: 'quads hipflex glutes core',
  w2: 'quads glutes shoulders arms inner', reverse: 'sides quads hipflex', triangle: 'sides hams glutes', revtriangle: 'hams sides upper',
  sideangle: 'sides quads glutes inner', pyramid: 'hams calves', widefold: 'hams inner lower', chair: 'quads glutes core shoulders',
  revchair: 'quads glutes sides upper', goddess: 'quads glutes inner', skandasana: 'inner hams quads', tree: 'calves core glutes inner',
  w3: 'hams glutes core upper', standsplit: 'hams glutes calves', dancer: 'quads hipflex chest shoulders', halfmoon: 'glutes sides core',
  eagle: 'shoulders upper glutes quads', handtotoe: 'hams core calves', crow: 'arms core shoulders', lowlunge: 'hipflex quads',
  lungetwist: 'hipflex sides upper', quadlunge: 'quads hipflex', pigeon: 'glutes hipflex', lizard: 'hipflex inner hams', halfsplit: 'hams calves',
  frog: 'inner glutes', seatedfold: 'hams lower calves', staff: 'core upper hams', headknee: 'hams sides lower', easy: 'lower inner',
  halflotus: 'glutes inner', cowface: 'shoulders arms glutes', hero: 'quads calves', vajra: 'quads calves', reclinedhero: 'quads hipflex',
  neck: 'neck shoulders', butterfly: 'inner glutes', upavistha: 'inner hams lower', twist: 'sides upper lower', boat: 'core hipflex',
  reversetable: 'arms glutes chest shoulders', deadbug: 'core', camel: 'chest hipflex quads lower', bridge: 'glutes hams chest lower',
  fish: 'chest neck upper', wheel: 'chest shoulders arms quads lower', kneeschest: 'lower glutes', happybaby: 'inner glutes lower',
  reclinedbutterfly: 'inner chest', supineleg: 'hams calves', supinetwist: 'lower sides glutes chest', legswall: 'hams calves lower',
  shoulderstand: 'neck core upper', plow: 'neck upper hams', squat: 'inner calves lower', sideplank: 'sides core arms shoulders',
  wildthing: 'chest shoulders hipflex', corpse: '', sidelying: '',
};
export const MUSCLES = Object.fromEntries(Object.entries(M).map(([k, v]) => [k, v ? v.split(' ') : []]));
export const areasOf = id => MUSCLES[id] || [];
/** How many of the wanted areas a pose works. */
export const hits = (id, want) => areasOf(id).filter(a => want.includes(a)).length;
