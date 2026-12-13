import { byId } from './poses.js';

const sun = () => [
  ['mountain', 10], ['upsalute', 6], ['fold', 8], ['halflift', 5], ['plank', 8], ['chaturanga', 4],
  ['updog', 6], ['downdog', 20], ['halflift', 5], ['fold', 8], ['upsalute', 6], ['mountain', 6]
];

// Sun salutation B: chair and warrior 1 added to the classic round.
const sunB = () => [
  ['mountain', 6], ['chair', 10], ['fold', 6], ['halflift', 4], ['plank', 6], ['chaturanga', 4], ['updog', 5], ['downdog', 12],
  ['w1', 15], ['downdog', 10], ['halflift', 4], ['fold', 6], ['chair', 10], ['mountain', 6]
];

// Moon salutation (Chandra Namaskar), a slow side-to-side flow done on the floor and standing.
const moon = () => [
  ['mountain', 8], ['upsalute', 8], ['goddess', 12], ['skandasana', 12], ['lowlunge', 12], ['child', 15], ['lowlunge', 12], ['skandasana', 12], ['goddess', 12], ['upsalute', 8], ['mountain', 8]
];

// Each step: [poseId, seconds]. Sided poses expand to right and left in the player.
export const FLOWS = [
  { id: 'morning', tag: 'morning', name: 'בוקר טוב', sub: 'להתעורר לאט ולהתחיל את היום ברעננות', icon: '🌅', level: 1, tone: 'sun',
    steps: [['easy', 45], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['child', 30], ['downdog', 30], ['lowlunge', 25], ['fold', 25], ['upsalute', 10], ['mountain', 15], ['w2', 25], ['triangle', 25], ['tree', 25], ['mountain', 20]] },
  { id: 'sun', tag: 'energy', name: 'ברכת השמש', sub: 'שלושה סבבים קלאסיים שמחממים את כל הגוף', icon: '☀️', level: 1, tone: 'sun',
    steps: [...sun(), ...sun(), ...sun(), ['child', 40]] },
  { id: 'back', tag: 'back', name: 'גב בריא', sub: 'שחרור לגב התחתון ולכתפיים אחרי יום ארוך', icon: '🌿', level: 1, tone: 'leaf',
    steps: [['child', 45], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['sphinx', 40], ['child', 30], ['downdog', 30], ['halflift', 10], ['fold', 30], ['kneeschest', 40], ['bridge', 25], ['kneeschest', 20], ['supinetwist', 40], ['corpse', 120]] },
  { id: 'night', tag: 'evening', name: 'לפני השינה', sub: 'האטה, נשימה ומתיחות רכות לשינה טובה', icon: '🌙', level: 1, tone: 'night',
    steps: [['easy', 60], ['butterfly', 60], ['seatedfold', 60], ['child', 60], ['kneeschest', 40], ['happybaby', 40], ['supinetwist', 45], ['legswall', 150], ['corpse', 180]] },
  { id: 'hips', tag: 'flex', name: 'פתיחת ירכיים', sub: 'תרגול עמוק לירכיים, לאגן ולגב התחתון', icon: '🦋', level: 2, tone: 'rose',
    steps: [['easy', 30], ['cat', 8], ['cow', 8], ['downdog', 30], ['lowlunge', 40], ['pigeon', 75], ['downdog', 20], ['squat', 40], ['butterfly', 60], ['seatedfold', 45], ['happybaby', 45], ['supinetwist', 40], ['corpse', 120]] },
  { id: 'strong', tag: 'strength', name: 'כוח ואיזון', sub: 'רגליים חזקות וליבה יציבה', icon: '🔥', level: 2, tone: 'fire',
    steps: [['mountain', 15], ['chair', 25], ['fold', 20], ['plank', 30], ['downdog', 20], ['w1', 30], ['w2', 30], ['reverse', 20], ['sideangle', 25], ['w3', 20], ['tree', 30], ['dancer', 20], ['sideplank', 20], ['boat', 20], ['child', 30], ['boat', 20], ['bridge', 25], ['corpse', 90]] },
  { id: 'quick', tag: 'short', name: '5 דקות לעצמי', sub: 'הפסקה קצרה בין המטלות', icon: '⏱️', level: 1, tone: 'sky',
    steps: [['mountain', 20], ['upsalute', 15], ['fold', 30], ['halflift', 10], ['chair', 20], ['tree', 25], ['mountain', 30], ['easy', 120]] },
  { id: 'gentle', tag: 'relax', name: 'יוגה עדינה', sub: 'תרגול רך לימים עייפים', icon: '🌸', level: 1, tone: 'rose',
    steps: [['easy', 60], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['child', 40], ['lowlunge', 30], ['w2', 25], ['mountain', 20], ['tree', 20], ['squat', 30], ['butterfly', 60], ['easy', 90]] },
  { id: 'intro', tag: 'morning', name: 'היכרות עם יוגה', sub: 'השיעור הראשון: התנוחות הבסיסיות, לאט ובנחת', icon: '🌱', level: 1, tone: 'leaf',
    steps: [['easy', 45], ['table', 15], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['child', 30], ['downdog', 25], ['fold', 25], ['halflift', 8], ['mountain', 20], ['upsalute', 10], ['w2', 25], ['tree', 20], ['staff', 20], ['seatedfold', 30], ['corpse', 120]] },
  { id: 'desk', tag: 'short', name: 'הפסקה מהמחשב', sub: 'צוואר, כתפיים וגב. אפשר גם בבגדי עבודה', icon: '💻', level: 1, tone: 'sky',
    steps: [['mountain', 15], ['upsalute', 12], ['neck', 40], ['fold', 25], ['halflift', 8], ['fold', 15], ['chair', 20], ['pyramid', 20], ['mountain', 15], ['upsalute', 12], ['mountain', 20]] },
  { id: 'core', tag: 'strength', name: 'ליבה חזקה', sub: 'בטן, גב וכתפיים יציבים. מאתגר אבל אפשרי', icon: '💪', level: 2, tone: 'fire',
    steps: [['table', 20], ['cat', 8], ['cow', 8], ['birddog', 20], ['plank', 30], ['child', 20], ['forearmplank', 30], ['dolphin', 20], ['sideplank', 20], ['child', 30], ['boat', 20], ['deadbug', 30], ['boat', 20], ['reversetable', 20], ['bridge', 25], ['kneeschest', 30], ['corpse', 90]] },
  { id: 'balance', tag: 'strength', name: 'איזון ומיקוד', sub: 'תנוחות על רגל אחת שמחדדות את הריכוז', icon: '🦩', level: 2, tone: 'lilac',
    steps: [['mountain', 20], ['upsalute', 10], ['chair', 20], ['tree', 30], ['eagle', 25], ['mountain', 10], ['w3', 20], ['halfmoon', 25], ['handtotoe', 20], ['dancer', 20], ['mountain', 15], ['easy', 60], ['corpse', 90]] },
  { id: 'flex', tag: 'flex', name: 'גמישות עמוקה', sub: 'מתיחות ארוכות לגב הרגליים, לירכיים ולגב', icon: '🌾', level: 1, tone: 'rose',
    steps: [['easy', 30], ['cat', 8], ['cow', 8], ['downdog', 30], ['lowlunge', 40], ['halfsplit', 40], ['lizard', 40], ['pigeon', 60], ['staff', 15], ['headknee', 40], ['seatedfold', 60], ['butterfly', 60], ['supineleg', 40], ['supinetwist', 40], ['corpse', 120]] },
  { id: 'energy', tag: 'energy', name: 'זרימת אנרגיה', sub: 'וינאסה דינמית: לוחמות, לאנג׳ים ונשימה שמחממת', icon: '⚡', level: 2, tone: 'sun',
    steps: [['mountain', 10], ['upsalute', 6], ['fold', 8], ['halflift', 5], ['plank', 10], ['chaturanga', 4], ['updog', 6], ['downdog', 15], ['threeleg', 10], ['highlunge', 25], ['w2', 20], ['reverse', 15], ['sideangle', 20], ['downdog', 10], ['goddess', 25], ['widefold', 30], ['chair', 20], ['fold', 15], ['upsalute', 6], ['mountain', 10], ['child', 30], ['corpse', 60]] },
  { id: 'yin', tag: 'relax', name: 'יין עמוק', sub: 'מעט תנוחות, החזקות ארוכות ושחרור עמוק', icon: '☯️', level: 1, tone: 'night',
    steps: [['child', 120], ['puppy', 90], ['sphinx', 150], ['child', 60], ['butterfly', 180], ['headknee', 120], ['supinetwist', 120], ['reclinedbutterfly', 180], ['legswall', 180], ['corpse', 180]] },
  { id: 'calm', tag: 'evening', name: 'להוריד הילוך', sub: 'נשימה ארוכה, כפיפות קדימה ומנוחה', icon: '🫧', level: 1, tone: 'sky',
    steps: [['easy', 60], ['neck', 40], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['child', 60], ['puppy', 40], ['fold', 40], ['seatedfold', 60], ['legswall', 120], ['reclinedbutterfly', 90], ['corpse', 180]] },
  { id: 'legs', tag: 'flex', name: 'רגליים קלילות', sub: 'אחרי ריצה, הליכה או יום על הרגליים', icon: '🏃‍♀️', level: 1, tone: 'leaf',
    steps: [['mountain', 15], ['fold', 30], ['downdog', 30], ['threeleg', 15], ['lowlunge', 35], ['halfsplit', 35], ['pyramid', 30], ['widefold', 40], ['squat', 30], ['supineleg', 45], ['happybaby', 30], ['legswall', 120], ['corpse', 90]] },
  { id: 'posture', tag: 'back', name: 'יציבה וחזה פתוח', sub: 'לפתוח את מה שהטלפון והמחשב סוגרים', icon: '🌻', level: 1, tone: 'sun',
    steps: [['mountain', 20], ['upsalute', 15], ['table', 10], ['cat', 8], ['cow', 8], ['puppy', 40], ['sphinx', 40], ['locust', 15], ['child', 20], ['locust', 15], ['cobra', 15], ['child', 30], ['bridge', 25], ['fish', 25], ['kneeschest', 30], ['corpse', 90]] },
  { id: 'advanced', tag: 'strength', name: 'שיעור מתקדם', sub: 'לימים עם הרבה כוח: עורב, גלגל ועמידת כתפיים', icon: '🌋', level: 3, tone: 'fire',
    steps: [...sun(), ...sun(), ['squat', 20], ['crow', 15], ['downdog', 15], ['highlunge', 25], ['w3', 20], ['halfmoon', 25], ['child', 20], ['bow', 15], ['child', 20], ['bridge', 20], ['wheel', 15], ['kneeschest', 30], ['shoulderstand', 40], ['plow', 30], ['fish', 25], ['corpse', 150]] },
  { id: 'prenatal', tag: 'relax', name: 'יוגה בהיריון', sub: 'עדין, בלי שכיבה על הבטן ובלי פיתולים עמוקים', icon: '🤰', level: 1, tone: 'rose',
    steps: [['easy', 60], ['neck', 30], ['table', 15], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['child', 40], ['w2', 25], ['goddess', 25], ['tree', 20], ['squat', 30], ['butterfly', 60], ['easy', 90]] },
  { id: 'moon', tag: 'evening', name: 'ברכת הירח', sub: 'רכה ומעגלית, אחותה השקטה של ברכת השמש', icon: '🌕', level: 1, tone: 'night',
    steps: [...moon(), ...moon(), ['child', 40], ['sidelying', 60]] },
  { id: 'neckshoulders', tag: 'short', name: 'צוואר וכתפיים', sub: 'לשחרר את מה שנאסף בעורף ובכתפיים', icon: '🧣', level: 1, tone: 'sky',
    steps: [['vajra', 30], ['neck', 45], ['cowface', 40], ['table', 10], ['threadneedle', 40], ['puppy', 45], ['cat', 8], ['cow', 8], ['child', 40], ['fish', 20], ['easy', 60]] },
  { id: 'period', tag: 'relax', name: 'נוחות בימי וסת', sub: 'תנוחות רכות שמרפות את הבטן והגב התחתון', icon: '🌷', level: 1, tone: 'rose',
    steps: [['easy', 60], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['child', 60], ['butterfly', 60], ['upavistha', 45], ['kneeschest', 45], ['reclinedbutterfly', 120], ['supinetwist', 45], ['sidelying', 120]] },
  { id: 'headache', tag: 'relax', name: 'הקלה לראש', sub: 'להרפות עיניים, לסת ועורף. בלי תנוחות הפוכות', icon: '🍃', level: 1, tone: 'leaf',
    steps: [['easy', 60], ['neck', 40], ['vajra', 30], ['child', 60], ['puppy', 30], ['seatedfold', 45], ['legswall', 150], ['corpse', 150]] },
  { id: 'travel', tag: 'short', name: 'אחרי טיסה או נסיעה', sub: 'להחזיר תנועה לגוף שישב שעות', icon: '✈️', level: 1, tone: 'sky',
    steps: [['mountain', 15], ['upsalute', 12], ['fold', 30], ['halflift', 8], ['squat', 30], ['skandasana', 20], ['lowlunge', 30], ['quadlunge', 25], ['downdog', 30], ['legswall', 120]] },
  { id: 'abs10', tag: 'strength', name: 'ליבה ב-10 דקות', sub: 'קצר וממוקד. תמיד אפשר להוריד ברכיים', icon: '🎯', level: 2, tone: 'fire',
    steps: [['table', 15], ['birddog', 20], ['kneeplank', 30], ['plank', 30], ['forearmplank', 30], ['child', 20], ['sideplank', 20], ['boat', 25], ['deadbug', 40], ['boat', 25], ['bridge', 30], ['kneeschest', 30], ['corpse', 60]] },
  { id: 'twists', tag: 'back', name: 'פיתולים מרעננים', sub: 'לסובב, לסחוט ולשחרר את עמוד השדרה', icon: '🌀', level: 2, tone: 'leaf',
    steps: [['easy', 30], ['table', 10], ['threadneedle', 35], ['downdog', 20], ['lungetwist', 30], ['revchair', 20], ['revtriangle', 25], ['mountain', 15], ['twist', 35], ['supinetwist', 45], ['corpse', 90]] },
  { id: 'warrior', tag: 'strength', name: 'רצף הלוחמות', sub: 'כוח ויציבות עם כל תנוחות הלוחמת', icon: '⚔️', level: 2, tone: 'sun',
    steps: [['mountain', 15], ['upsalute', 8], ['fold', 10], ['downdog', 20], ['w1', 30], ['humble', 25], ['w2', 30], ['reverse', 20], ['sideangle', 25], ['skandasana', 20], ['w3', 20], ['standsplit', 20], ['mountain', 15], ['child', 40], ['corpse', 90]] },
  { id: 'full45', tag: 'energy', name: 'שיעור מלא', sub: 'כמו בסטודיו: חימום, עמידה, איזון, רצפה והרפיה', icon: '🧘‍♀️', level: 2, tone: 'lilac',
    steps: [['easy', 90], ['neck', 40], ['table', 15], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['threadneedle', 40], ['child', 40], ['downdog', 40], ...sun(), ...sun(),
      ['highlunge', 35], ['w2', 35], ['reverse', 25], ['triangle', 35], ['pyramid', 30], ['widefold', 45], ['goddess', 30], ['tree', 35], ['eagle', 25], ['standsplit', 25], ['mountain', 20],
      ['child', 30], ['locust', 20], ['bow', 20], ['child', 30], ['bridge', 30], ['bridge', 30], ['pigeon', 60], ['headknee', 45], ['seatedfold', 60], ['butterfly', 60],
      ['supineleg', 45], ['supinetwist', 45], ['happybaby', 40], ['corpse', 300]] },
  { id: 'wakeup', tag: 'morning', name: 'בוקר במיטה', sub: 'תנועות עדינות עוד לפני שקמים מהמיטה', icon: '🛏️', level: 1, tone: 'sun',
    steps: [['kneeschest', 40], ['supineleg', 30], ['supinetwist', 40], ['happybaby', 30], ['bridge', 20], ['easy', 45], ['neck', 30], ['vajra', 30], ['table', 10], ['cat', 8], ['cow', 8], ['child', 30]] },
];

FLOWS.push(
  { id: 'prerun', tag: 'energy', name: 'חימום לפני ריצה', sub: 'להעיר את הרגליים והירכיים לפני שיוצאות לדרך', icon: '👟', level: 1, tone: 'fire',
    steps: [['mountain', 10], ['upsalute', 6], ['fold', 15], ['halflift', 6], ['lowlunge', 20], ['downdog', 25], ['threeleg', 10], ['highlunge', 20], ['chair', 20], ['w2', 20], ['tree', 20], ['mountain', 10]] },
  { id: 'sunb', tag: 'energy', name: 'ברכת השמש ב׳', sub: 'הגרסה החזקה: כיסא ולוחמת 1 בכל סבב', icon: '🔥', level: 2, tone: 'sun',
    steps: [...sunB(), ...sunB(), ...sunB(), ['child', 40]] },
  { id: 'back5', tag: 'short', name: '5 דקות לגב', sub: 'שחרור מהיר לגב התחתון, על הרצפה', icon: '🌱', level: 1, tone: 'leaf',
    steps: [['child', 40], ['cat', 6], ['cow', 6], ['cat', 6], ['cow', 6], ['cat', 6], ['cow', 6], ['sphinx', 30], ['kneeschest', 30], ['supinetwist', 30], ['corpse', 40]] },
  { id: 'hipsopen', tag: 'flex', name: 'ירכיים חופשיות', sub: 'פחות מתוח, יותר רך: לאנג׳ים, יונה ופרפר', icon: '🦋', level: 2, tone: 'rose',
    steps: [['table', 10], ['cat', 6], ['cow', 6], ['downdog', 25], ['lowlunge', 30], ['lizard', 35], ['pigeon', 50], ['butterfly', 45], ['happybaby', 40], ['reclinedbutterfly', 60], ['corpse', 90]] },
);

export const BREATHS = [
  { id: 'box', name: 'נשימת קופסה', sub: 'מרגיעה ומחדדת ריכוז', icon: '◻️', pattern: [['in', 4], ['hold', 4], ['out', 4], ['hold', 4]], rounds: 8 },
  { id: '478', name: 'נשימת 4-7-8', sub: 'לפני השינה או ברגע של לחץ', icon: '🌙', pattern: [['in', 4], ['hold', 7], ['out', 8]], rounds: 5 },
  { id: 'coherent', name: 'נשימה מאוזנת', sub: '5.5 שניות פנימה, 5.5 החוצה', icon: '〰️', pattern: [['in', 5.5], ['out', 5.5]], rounds: 16 },
  { id: 'calm', name: 'נשיפה ארוכה', sub: 'נשיפה כפולה מהשאיפה, להרגעה מהירה', icon: '🍃', pattern: [['in', 4], ['out', 8]], rounds: 10 },
  { id: 'energy', name: 'נשימה מעוררת', sub: 'שאיפה ארוכה ונשיפה קצרה, להתעוררות', icon: '⚡', pattern: [['in', 6], ['hold', 2], ['out', 3]], rounds: 10 },
  { id: 'sigh', name: 'אנחה מרגיעה', sub: 'שתי שאיפות קצרות ונשיפה ארוכה ואיטית', icon: '😮‍💨', pattern: [['in', 2], ['in2', 1], ['out', 6]], rounds: 8,
    note: 'שאפי דרך האף, ובסוף השאיפה הוסיפי עוד ״לגימה״ קטנה של אוויר. אחר כך נשפי לאט ובארוכה מהפה.' },
  { id: 'nadi', name: 'נשימה לסירוגין', sub: 'נאדי שודהנה: נחיר אחד בכל פעם, לאיזון ושקט', icon: '🌗', pattern: [['inL', 4], ['outR', 4], ['inR', 4], ['outL', 4]], rounds: 8,
    note: 'סגרי את הנחיר הימני באגודל ימין, ואת השמאלי בקמיצה. עקבי אחרי ההנחיות על המסך.' },
  { id: 'bee', name: 'נשימת דבורה', sub: 'בהראמרי: זמזום רך בנשיפה שמרגיע את הראש', icon: '🐝', pattern: [['in', 4], ['hum', 8]], rounds: 8,
    note: 'שאפי דרך האף, ובנשיפה זמזמי ״מממ״ עם שפתיים סגורות. אפשר לסגור את האוזניים בעדינות עם האגודלים.' },
  { id: 'triangle', name: 'נשימה משולשת', sub: 'שאיפה, החזקה, נשיפה: שלושה צדדים שווים', icon: '🔺', pattern: [['in', 4], ['hold', 4], ['out', 4]], rounds: 10 },
  { id: 'sleepy', name: 'נשימה לשינה', sub: 'נשיפה ארוכה ועצירה קצרה, לפני שנרדמים', icon: '💤', pattern: [['in', 4], ['out', 7], ['hold', 2]], rounds: 10 },
  { id: 'soft', name: 'קופסה רכה', sub: 'גרסה קלה וקצרה של נשימת קופסה', icon: '🟩', pattern: [['in', 3], ['hold', 3], ['out', 3], ['hold', 3]], rounds: 10 },
];
export const PHASE = { in: 'שאיפה', in2: 'עוד קצת', out: 'נשיפה', hold: 'החזקה', inL: 'שאיפה משמאל', inR: 'שאיפה מימין', outL: 'נשיפה משמאל', outR: 'נשיפה מימין', hum: 'זמזום בנשיפה' };
export const FLOW_TAGS = { morning: 'בוקר', evening: 'ערב ושינה', back: 'גב ויציבה', flex: 'גמישות', strength: 'כוח ואיזון', energy: 'אנרגיה', relax: 'רוגע', short: 'קצר' };

// Multi-day programmes. Each day is 'f:<flowId>', 'b:<breathId>' or 'm:<minutes>' (meditation).
export const PROGRAMS = [
  { id: 'start7', name: '7 ימים להתחלה', sub: 'שבוע ראשון רך, כל יום שיעור קצר אחר', icon: '🌱', tone: 'leaf',
    days: ['f:intro', 'f:morning', 'b:calm', 'f:back', 'f:quick', 'f:gentle', 'f:night'] },
  { id: 'back14', name: '14 יום לגב בריא', sub: 'שבועיים של שחרור, חיזוק ויציבה טובה יותר', icon: '🌿', tone: 'sky',
    days: ['f:back', 'f:desk', 'f:posture', 'b:coherent', 'f:back', 'f:core', 'f:calm', 'f:posture', 'f:desk', 'f:flex', 'f:back', 'f:core', 'f:yin', 'f:posture'] },
  { id: 'strong21', name: '21 יום של כוח', sub: 'שלושה שבועות לליבה, לאיזון ולרגליים חזקות', icon: '🔥', tone: 'fire',
    days: ['f:sun', 'f:core', 'f:balance', 'f:flex', 'f:strong', 'f:energy', 'f:yin', 'f:sun', 'f:core', 'f:balance', 'f:legs', 'f:strong', 'f:energy', 'f:yin',
      'f:energy', 'f:core', 'f:balance', 'f:flex', 'f:strong', 'f:advanced', 'f:yin'] },
  { id: 'calm7', name: 'שבוע של שקט', sub: 'נשימה, מדיטציה ויוגה רכה לתקופה עמוסה', icon: '🕊️', tone: 'night',
    days: ['b:sigh', 'f:calm', 'm:5', 'f:night', 'b:nadi', 'f:yin', 'm:10'] },
  { id: 'habit30', name: '30 יום להרגל', sub: 'כל יום קצת, עד שזה נעשה חלק מהיום', icon: '🗓️', tone: 'lilac',
    days: ['f:intro', 'f:morning', 'b:coherent', 'f:back', 'f:desk', 'f:gentle', 'm:5', 'f:sun', 'f:neckshoulders', 'f:legs', 'f:quick', 'f:core', 'b:sigh', 'f:yin',
      'f:moon', 'f:posture', 'f:balance', 'f:twists', 'f:flex', 'm:10', 'f:calm', 'f:energy', 'f:warrior', 'f:hips', 'f:abs10', 'b:nadi', 'f:night', 'f:strong', 'f:full45', 'f:yin'] },
  { id: 'evening7', name: 'שבוע של שינה טובה', sub: 'כל ערב תרגול קצר ורגוע לפני השינה', icon: '😴', tone: 'night',
    days: ['f:night', 'b:478', 'f:moon', 'f:calm', 'b:bee', 'f:yin', 'f:night'] },
  { id: 'flex10', name: '10 ימים לגמישות', sub: 'להגיע קרוב יותר לבהונות, בלי לחץ', icon: '🌾', tone: 'rose',
    days: ['f:flex', 'f:legs', 'f:hips', 'f:yin', 'f:flex', 'f:sun', 'f:legs', 'f:hips', 'f:flex', 'f:yin'] },
];

/** Expands a step list into player steps, splitting sided poses into right then left. */
export function expand(steps) {
  const out = [];
  for (const [id, sec] of steps) {
    const p = byId[id]; if (!p) continue;
    if (p.sided) { out.push({ id, sec, side: 'r' }, { id, sec, side: 'l' }); }
    else out.push({ id, sec });
  }
  return out;
}
export const totalSec = steps => expand(steps).reduce((s, x) => s + x.sec, 0);
