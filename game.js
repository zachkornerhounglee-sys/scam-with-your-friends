const $ = (id) => document.getElementById(id);
const APP_ID = 'com.callcentrechaos.browser-game';
const MAX_CREW = 8;

let room = null;
let intentAction = null;
let snapshotAction = null;
let chatAction = null;
let myId = 'solo';
let isHost = true;
let localMode = true;
let roomCode = '';
let gameState = null;
let tickHandle = null;
let helloHandle = null;
let toastHandle = null;
let chatMessages = [];
let networkReady = false;
let nameValue = localStorage.getItem('ccc-name') || 'Scout';
let upgrades = JSON.parse(localStorage.getItem('ccc-upgrades') || '[]');
let cashBank = Number(localStorage.getItem('ccc-cash') || 0);

const CALL_TEMPLATES = [
  {
    icon: '📦', type: 'DELIVERY MESSAGE', title: 'The mystery parcel fee', caller: 'Mia Parker', role: 'Very confused online shopper',
    quote: 'I got a text saying my parcel is stuck and I need to pay a tiny fee through a link. But the delivery app says everything is fine. Should I pay it?',
    clue: 'The message arrived unexpectedly, uses a payment link, and does not match the official delivery app.',
    options: [
      'Open the link and pay quickly so the parcel is not returned.',
      'Check the delivery company using its official app or website, not the message link.',
      'Reply to the text with your address and card details.'
    ], correct: 1,
    explain: 'Good catch. Check deliveries through the official app or website you open yourself. Do not use unexpected payment links.'
  },
  {
    icon: '🏦', type: 'BANK ALERT', title: 'The “safe account” call', caller: 'Graham Bell', role: 'Retired music teacher',
    quote: 'Someone claiming to be from my bank says my account is in danger and I must move my money to a “safe account” right now. They sound very serious.',
    clue: 'A caller is creating urgency and asking for a money transfer. Real bank staff should not ask you to move money to a stranger’s account.',
    options: [
      'End the call and contact the bank using the number on your card or its official app.',
      'Follow their instructions because they know your name.',
      'Give them the one-time code they just sent.'
    ], correct: 0,
    explain: 'Exactly. End unexpected calls and contact your bank through a trusted channel. Never share one-time codes.'
  },
  {
    icon: '🎁', type: 'PRIZE NOTIFICATION', title: 'The suspicious giveaway', caller: 'Jayden Cole', role: 'Extremely excited student',
    quote: 'A message says I won a new gaming setup. It wants my account password to “confirm I am the winner”. I did enter a giveaway once, though.',
    clue: 'A prize should not require your account password. The caller has not verified that the giveaway is real.',
    options: [
      'Send the password, then change it later.',
      'Ask the message sender to prove it by sending another link.',
      'Do not share the password. Check the giveaway through the organiser’s official page.'
    ], correct: 2,
    explain: 'Correct. Never give out passwords to claim a prize. Check competitions through the organiser’s real page.'
  },
  {
    icon: '🛠️', type: 'TECH SUPPORT', title: 'The pop-up warning', caller: 'Rita Nguyen', role: 'Neighbourhood cake decorator',
    quote: 'My laptop showed a huge warning saying I have a virus and must call a number on the screen. It is making a very loud beep. What do I do?',
    clue: 'A random pop-up is using scary warnings and directing the caller to a phone number. That is not a trustworthy support channel.',
    options: [
      'Call the number in the pop-up immediately.',
      'Close the page or browser, then contact the device maker through its official support site if needed.',
      'Install whatever the pop-up recommends.'
    ], correct: 1,
    explain: 'Nice work. Do not trust support numbers or downloads shown in alarming pop-ups. Use the device maker’s official support.'
  },
  {
    icon: '🛍️', type: 'MARKETPLACE', title: 'The “payment sent” screenshot', caller: 'Oliver West', role: 'Selling a very large beanbag',
    quote: 'A buyer sent me a screenshot saying they paid extra and wants me to send the item today. The money is not showing in my account yet.',
    clue: 'A screenshot is not proof that money arrived. The caller should check their own payment account directly.',
    options: [
      'Post the item now because the screenshot looks official.',
      'Check the payment in the official account or app and wait until it actually arrives.',
      'Refund the buyer’s “extra” payment using a different payment method.'
    ], correct: 1,
    explain: 'Right. Check your own account directly. Screenshots and emails can be faked; wait until the payment is visible.'
  },
  {
    icon: '🧾', type: 'INVOICE ALERT', title: 'The changed bank details', caller: 'Nora Ellis', role: 'Runs a tiny pottery studio',
    quote: 'A supplier emailed an invoice with new bank details. The email says they changed banks and asks me to pay it before the end of the day.',
    clue: 'Payment details changed unexpectedly. Verify the change using a contact method you already trust, not the new email.',
    options: [
      'Pay the new details because the invoice has the supplier logo.',
      'Reply to the email and ask if the change is real.',
      'Confirm the change with the supplier using a known phone number or contact method before paying.'
    ], correct: 2,
    explain: 'Good decision. Independently verify changed payment details with a trusted contact before making a payment.'
  },
  {
    icon: '🚗', type: 'PARKING NOTICE', title: 'The mystery parking fine', caller: 'Toby James', role: 'Professional sandwich critic',
    quote: 'I received a parking fine by text, but I was nowhere near that city. The message says I have one hour to pay or my licence will be suspended.',
    clue: 'The location does not match the caller, and the message uses pressure. Official notices can be checked through the relevant authority.',
    options: [
      'Use the authority’s official website, reached independently, to check whether the notice exists.',
      'Pay the fee straight away to avoid trouble.',
      'Send a photo of your licence to the message sender.'
    ], correct: 0,
    explain: 'Exactly. Check notices through the relevant authority’s official website or contact details.'
  },
  {
    icon: '📱', type: 'ACCOUNT WARNING', title: 'The login code request', caller: 'Amara Singh', role: 'Collects novelty mugs',
    quote: 'A person on the phone says they are helping secure my account. They asked me to read out a code that just appeared on my phone.',
    clue: 'A one-time code can let someone access an account. It should never be shared with a caller.',
    options: [
      'Read the code because they are helping you.',
      'Hang up and check the account using its official app or website. Never share the code.',
      'Send them a screenshot of the code instead.'
    ], correct: 1,
    explain: 'Correct. One-time codes are private. End the call and check your account through its official app or website.'
  },
  {
    icon: '🐾', type: 'PET RESCUE MESSAGE', title: 'The urgent pet donation', caller: 'Ellie Brooks', role: 'Owner of a very loud parrot',
    quote: 'A social post says a local animal shelter needs urgent donations, but the payment account has a different name. I really want to help.',
    clue: 'The cause may be real, but the payment destination is not clearly connected to the organisation.',
    options: [
      'Donate through the link in the post before the deadline.',
      'Share the post widely so someone else can check it.',
      'Find the shelter’s official website or contact it directly to confirm the fundraiser.'
    ], correct: 2,
    explain: 'Great. Verify fundraisers with the organisation directly and donate through its official channels.'
  }
];


// Local caller AI: scenario facts, personality, memory, trust and stress are
// simulated in the host browser, then shared through the normal room snapshot.
// This keeps the game fully static-host friendly: no API key or AI server needed.
const CALLER_INTEL = {
  'The mystery parcel fee': {
    source: 'It came from a random mobile number. The sender name is just “Delivery Update”, not the courier I normally use.',
    request: 'They want me to pay a small redelivery fee through a link in the text.',
    pressure: 'The text says the parcel will be sent back tonight if I do not pay straight away.',
    verification: 'I opened my usual delivery app myself. It shows the parcel is moving normally and has no fee listed.',
    context: 'I was expecting a parcel, which is why the message looked believable at first.'
  },
  'The “safe account” call': {
    source: 'The person called me out of the blue and said they were from the bank’s security team. I did not call the bank first.',
    request: 'They want me to move my savings to a different account and read out a one-time security code.',
    pressure: 'They keep saying I must act now or I could lose access to my account.',
    verification: 'I have not contacted my bank independently. The number on my phone is only the number that called me.',
    context: 'They knew my name, but I have not confirmed who they really are.'
  },
  'The suspicious giveaway': {
    source: 'It was a direct message from an account using the giveaway organiser’s logo. I have not checked whether the account is genuine.',
    request: 'They want my account password to confirm my identity before they send the prize.',
    pressure: 'They say I have been selected but need to confirm today or they will choose another winner.',
    verification: 'I have not found the giveaway announcement on the organiser’s real page yet.',
    context: 'I did enter a competition recently, so I got excited and did not think much about the message.'
  },
  'The pop-up warning': {
    source: 'It appeared inside a browser tab while I was looking at a normal website. It was not a notification from my computer security app.',
    request: 'The pop-up tells me to call its number and install a support program.',
    pressure: 'It is flashing a countdown and making a loud beeping noise. It says I should not close the page.',
    verification: 'I have not contacted the computer maker or checked my security software. I only saw the warning in that tab.',
    context: 'The computer is still responding. I cannot tell whether anything is actually wrong.'
  },
  'The “payment sent” screenshot': {
    source: 'The buyer contacted me through the marketplace chat. The payment proof is only an image they sent me.',
    request: 'They want me to hand over the item now. They also mention an extra payment that I would supposedly need to send back.',
    pressure: 'They say a courier is already waiting and I will waste their time if I do not send it immediately.',
    verification: 'I checked my own payment app. There is no completed payment or pending deposit showing.',
    context: 'The screenshot looks polished, but I cannot find the payment in my own account.'
  },
  'The changed bank details': {
    source: 'The change arrived in an email that looks like it came from my supplier. The reply address is slightly different from the one I usually use.',
    request: 'They want me to send the invoice payment to a new bank account.',
    pressure: 'The email says the invoice is due today and asks me not to delay the transfer.',
    verification: 'I have not spoken to my regular supplier contact using the phone number I already had saved.',
    context: 'The invoice amount and logo look familiar, but the payment details are different.'
  },
  'The mystery parking fine': {
    source: 'It came by text from a sender label that looks like a parking authority, but I do not recognise the web address.',
    request: 'They want me to pay the fine through the link in the message and enter my licence details.',
    pressure: 'It threatens extra penalties and says I only have one hour to pay.',
    verification: 'I have not checked the authority’s official website. The city named in the message is somewhere I have not visited.',
    context: 'The message includes a vehicle reference, but the location does not make sense to me.'
  },
  'The login code request': {
    source: 'A stranger called me and said they were helping with account security. I did not request help or start a support chat.',
    request: 'They want me to read out a code that just arrived on my phone.',
    pressure: 'They say the code will expire soon and keep asking me to hurry.',
    verification: 'I have not opened the service’s official app or website to check the alert. I have not contacted support myself.',
    context: 'I was not trying to sign in anywhere when the code arrived.'
  },
  'The urgent pet donation': {
    source: 'I saw it in a social media post shared by someone I do not know. The post uses the animal shelter’s name and photos.',
    request: 'It asks me to donate to a payment account with a different name from the shelter.',
    pressure: 'The post says the animals need help immediately and the fundraiser will close tonight.',
    verification: 'I have not checked the shelter’s official website or contacted them directly about this fundraiser.',
    context: 'I genuinely want to help the animals, but I do not know who controls the payment account.'
  }
};

const CALLER_PERSONALITIES = [
  { id: 'nervous', label: 'NERVOUS', opener: 'Sorry, I am a little flustered. ', warmth: 'I appreciate you being patient with me.' },
  { id: 'chatty', label: 'VERY CHATTY', opener: 'Right, let me explain the whole thing. ', warmth: 'Thanks for listening. I know I can ramble.' },
  { id: 'skeptical', label: 'SKEPTICAL', opener: 'I am not completely convinced by any of this. ', warmth: 'Okay, that is a fair question.' },
  { id: 'rushed', label: 'IN A HURRY', opener: 'I do not have much time, but ', warmth: 'Thanks. I will slow down and check.' },
  { id: 'embarrassed', label: 'EMBARRASSED', opener: 'This might sound silly, but ', warmth: 'That makes me feel a lot less awkward about asking.' },
  { id: 'calm', label: 'CALM AND PRACTICAL', opener: 'Here is what I know. ', warmth: 'That is helpful. I can work with that.' }
];

function clampNumber(value, min, max) { return Math.max(min, Math.min(max, value)); }
function callerMood(ai) {
  if (!ai) return 'UNCERTAIN';
  if (ai.stress >= 78) return 'OVERWHELMED';
  if (ai.trust >= 78 && ai.stress <= 40) return 'REASSURED';
  if (ai.trust <= 25) return 'GUARDED';
  if ((ai.confidence || 0) >= 72 && ai.stress <= 48) return 'CLEAR-HEADED';
  if (ai.stress <= 30) return 'CALM';
  return 'UNCERTAIN';
}

const CALLER_TOPICS = {
  source: { label: 'Sender / origin', prompt: 'Who contacted you, and where did it come from?' },
  request: { label: 'What they want', prompt: 'What are they asking you to do?' },
  pressure: { label: 'Pressure / urgency', prompt: 'Are they trying to rush or frighten you?' },
  verification: { label: 'Independent check', prompt: 'Have you checked with the organisation yourself?' },
  context: { label: 'Background', prompt: 'What else happened before they contacted you?' }
};

// The caller is a stateful conversation character, not a fixed set of canned answers.
// A small semantic intent scorer works offline, remembers earlier turns and reacts to tone.
const CALLER_INTENTS = {
  source: ['who contacted', 'who called', 'who sent', 'where did it come from', 'where was it from', 'what number', 'which number', 'sender', 'source', 'email address', 'phone number', 'text message', 'direct message', 'account that sent', 'how did they contact', 'who is it from', 'who are they'],
  request: ['what do they want', 'what are they asking', 'what did they ask', 'asking me to', 'want me to', 'want from you', 'password', 'passcode', 'one time code', 'verification code', 'security code', 'bank details', 'personal details', 'card details', 'money transfer', 'send money', 'install software', 'download an app', 'remote access', 'payment', 'pay a fee'],
  pressure: ['are they rushing', 'why the hurry', 'deadline', 'urgent', 'urgency', 'rush', 'hurry', 'countdown', 'expires', 'expire', 'right now', 'immediately', 'today only', 'threat', 'threatening', 'penalty', 'consequence', 'scare', 'frighten', 'pressure', 'time limit'],
  verification: ['have you checked', 'did you check', 'verify', 'verified', 'official', 'independently', 'independent check', 'trusted number', 'known number', 'real website', 'official app', 'contact the bank', 'contact them directly', 'call them yourself', 'genuine', 'proof', 'confirmed', 'check your account', 'looked in your app'],
  context: ['what happened before', 'what else happened', 'tell me more', 'more about it', 'why did you', 'what were you doing', 'were you expecting', 'background', 'context', 'anything unusual', 'what happened next', 'how did it start']
};
const CALLER_WORD_GROUPS = {
  source: ['sender','number','email','message','text','called','contacted','origin','account','address','website','link','came'],
  request: ['want','asking','asked','password','code','money','payment','pay','transfer','install','download','details','access','share','send'],
  pressure: ['rush','urgent','urgency','deadline','hurry','expire','countdown','threat','penalty','scared','immediately','today','pressure','force'],
  verification: ['verify','verified','official','independent','check','checked','confirm','confirmed','genuine','real','trusted','app','bank','website','contact'],
  context: ['before','after','expecting','happened','story','background','usual','normally','surprised','remember','context']
};
function normaliseIntentText(value) {
  return String(value || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
}
function scoreIntent(text, topic) {
  let score = 0;
  for (const phrase of CALLER_INTENTS[topic] || []) {
    if (text.includes(phrase)) score += phrase.includes(' ') ? 3.2 : 1.6;
  }
  const words = new Set(text.split(' '));
  for (const word of CALLER_WORD_GROUPS[topic] || []) if (words.has(word)) score += 1.05;
  if (topic === 'verification' && /\b(check|confirm|verify)\b/.test(text)) score += 1.4;
  if (topic === 'source' && /\b(who|where|number|sender)\b/.test(text)) score += 1.2;
  return score;
}
function classifyCallerMessage(message) {
  const text = normaliseIntentText(message);
  if (!text) return 'general';
  const safeAdvice = /\b(don't|do not|never|avoid|shouldn't|should not|wouldn't|would not|refuse to)\b.{0,55}\b(pay|transfer|share|read out|give|send|click|open|install|download|reply with)\b/.test(text)
    || /\b(pause|hang up|end the call|close the tab|use the official app|contact the bank yourself|check independently|don't rush|no rush)\b/.test(text);
  const unsafeAdvice = /\b(click|open|follow|pay|transfer|share|give|read out|send|install|download)\b.{0,42}\b(link|password|code|money|details|software|app|account|card|fee|payment)\b/.test(text)
    || /\b(pay immediately|send the money now|share your password|read out the code|give them your code|install remote access)\b/.test(text);
  if (unsafeAdvice && !safeAdvice) return 'unsafe';
  if (safeAdvice) return 'reassure';
  if (/\b(sorry|understand|must be|sounds stressful|that sounds|take your time|no rush|you did the right thing|not your fault|don't worry|do not worry|we can work|i can help|stay calm|you're not silly|you are not silly)\b/.test(text)) return 'reassure';
  let best = 'general';
  let bestScore = 0;
  for (const topic of Object.keys(CALLER_INTENTS)) {
    const score = scoreIntent(text, topic);
    if (score > bestScore) { bestScore = score; best = topic; }
  }
  if (bestScore >= 2.1) return best;
  if (/\b(what should i do|what do you think|is it safe|is this real|does that sound|should i|can you explain|help me decide)\b/.test(text)) return 'general';
  return 'general';
}
function getCallerPersona(ai) {
  return CALLER_PERSONALITIES.find((item) => item.id === ai.personality) || CALLER_PERSONALITIES[5];
}
function voiceCaller(persona, message, turn) {
  const styles = {
    nervous: ['I think… ', 'Sorry, I am still a bit unsure, but ', 'Okay, let me think. '],
    chatty: ['Right, so, ', 'Oh! Another thing I should mention: ', 'Let me explain that a bit better. '],
    skeptical: ['That is what I can confirm: ', 'I want to be accurate, so ', 'Fair question. What I know is '],
    rushed: ['', 'Quickly, the important part is ', 'Right, the key detail is '],
    embarrassed: ['I hope this makes sense: ', 'This is probably obvious, but ', 'I feel better talking it through. '],
    calm: ['', 'To be precise, ', 'The detail I can confirm is ']
  };
  const choices = styles[persona.id] || styles.calm;
  return `${choices[turn % choices.length]}${message}`;
}
function updateCallerConfidence(ai) {
  const revealed = ai.revealed || [];
  const weights = { source: 16, request: 23, pressure: 18, verification: 27, context: 8 };
  const evidence = revealed.reduce((sum, key) => sum + (weights[key] || 0), 0);
  ai.confidence = clampNumber(Math.round(evidence + (ai.clarity || 0) * 0.14), 0, 100);
  ai.mood = callerMood(ai);
}
function getCallerSuggestion(ai) {
  const missing = ['verification', 'request', 'source', 'pressure'].find((key) => !(ai.revealed || []).includes(key));
  if (missing === 'verification') return 'NEXT BEST QUESTION: ask whether they checked through a trusted official channel.';
  if (missing === 'request') return 'NEXT BEST QUESTION: find out exactly what the message or caller wants.';
  if (missing === 'source') return 'NEXT BEST QUESTION: establish who made contact and where the message came from.';
  if (missing === 'pressure') return 'NEXT BEST QUESTION: check whether a deadline, threat or countdown is being used.';
  return 'CASE NOTES: enough details have been gathered to make a careful decision.';
}
function makeCallerReply(call, topic, previousCount, playerText) {
  const ai = call.aiState;
  const persona = getCallerPersona(ai);
  const intel = call.intel || CALLER_INTEL[call.title] || {};
  const vary = (items, offset = 0) => items[(ai.turns + offset) % items.length];
  if (topic === 'unsafe') {
    ai.trust = clampNumber(ai.trust - (persona.id === 'skeptical' ? 9 : 15), 0, 100);
    ai.stress = clampNumber(ai.stress + 15, 0, 100);
    ai.patience = clampNumber((ai.patience ?? 65) - 8, 0, 100);
    return vary([
      'I do not feel comfortable doing that while I cannot confirm who contacted me. Can we pause and check through a trusted, official channel first?',
      'That sounds risky. The person on the other end is the one asking me to act, so I would rather verify it independently before doing anything.',
      'I am not going to share information or send money while I am unsure. I think I need to stop and check this another way.'
    ]);
  }
  if (topic === 'reassure') {
    const boost = persona.id === 'nervous' || persona.id === 'embarrassed' ? 17 : 11;
    ai.trust = clampNumber(ai.trust + boost, 0, 100);
    ai.stress = clampNumber(ai.stress - (persona.id === 'rushed' ? 10 : 16), 0, 100);
    ai.patience = clampNumber((ai.patience ?? 65) + 12, 0, 100);
    ai.clarity = clampNumber(ai.clarity + 5, 0, 100);
    return vary([
      'Thank you. I was getting caught up in the pressure. I can pause and check this properly instead of deciding on the spot.',
      `${persona.warmth} I will not pay, click or share anything until I have checked using contact details I already trust.`,
      'That helps. I was worried I would get into trouble for taking too long, but I can slow down and work out what is actually happening.'
    ]);
  }
  if (topic === 'general') {
    ai.trust = clampNumber(ai.trust + 3, 0, 100);
    ai.patience = clampNumber((ai.patience ?? 65) - 1, 0, 100);
    const text = normaliseIntentText(playerText);
    if (/\b(what should|what do you think|is it safe|is this real|should i|next step|what now)\b/.test(text)) {
      return vary([
        'I think the safest thing is to stop interacting with that message for now. I would like to check the organisation through its real app or website, opened separately.',
        'I cannot prove who sent it yet. I would rather not click anything or give them information until I have checked with the organisation using a trusted contact method.',
        'Could we work out what they are asking for and whether the request makes sense? I do not want to make a decision just because the message sounds convincing.'
      ]);
    }
    if (/\b(why|how come|believe|convincing|realistic)\b/.test(text)) {
      return `${intel.context || 'I have not checked the details carefully yet.'} Looking back, I can see why I should verify it before trusting it.`;
    }
    return vary([
      'I am still trying to put the pieces together. I do not want to guess, so let us check what we know one detail at a time.',
      'I remember a few things, but I am not sure which matters most. You can ask me about the sender, the request or whether I checked it independently.',
      'I would rather be careful than make something up. The message has not been independently verified yet.'
    ]);
  }
  const fact = intel[topic] || 'I do not have any more detail about that part.';
  if (previousCount >= 2) {
    ai.trust = clampNumber(ai.trust - (persona.id === 'chatty' ? 0 : 2), 0, 100);
    const alternatives = {
      source: 'I have already explained where it appeared. I cannot confirm the identity behind it from the sender name alone.',
      request: 'I think we have covered what they want. The important part is that I should not provide it until the request is verified.',
      pressure: 'That is all the pressure I can remember. I do know they wanted me to act before I had time to check.',
      verification: 'I have not done any other independent check. I should use contact details from a source I already trust.',
      context: 'That is the background I remember. I do not want to fill in any gaps by guessing.'
    };
    return vary([`${alternatives[topic] || 'I think I have covered that.'} ${fact}`, `I told you the main detail already. ${fact}`]);
  }
  const trustGain = topic === 'verification' ? 8 : 5;
  ai.trust = clampNumber(ai.trust + trustGain, 0, 100);
  ai.stress = clampNumber(ai.stress - (topic === 'pressure' ? 8 : 4), 0, 100);
  ai.clarity = clampNumber(ai.clarity + (topic === 'verification' ? 28 : 19), 0, 100);
  ai.patience = clampNumber((ai.patience ?? 65) + 3, 0, 100);
  if (topic === 'verification' && /not contacted|have not|not found|not checked|no completed|cannot tell/.test(fact.toLowerCase())) {
    return voiceCaller(persona, `${fact} So, I have not actually confirmed this with the real organisation.`, ai.turns);
  }
  return voiceCaller(persona, `${fact} ${vary([
    'That detail made me pause.',
    'I did not think much about that at first.',
    'I can see why that might matter now.'
  ])}`, ai.turns);
}
function processCallerTalk(call, senderId, topic, playerText) {
  if (!call.aiState) {
    const personality = CALLER_PERSONALITIES[Math.floor(Math.random() * CALLER_PERSONALITIES.length)];
    call.aiState = { personality: personality.id, trust: 42, stress: 58, clarity: 0, confidence: 0, patience: 65, asked: {}, revealed: [], turns: 0, memory: [] };
  }
  if (!Array.isArray(call.dialogue)) call.dialogue = [];
  const ai = call.aiState;
  if (!Array.isArray(ai.memory)) ai.memory = [];
  if (!Array.isArray(ai.revealed)) ai.revealed = [];
  const safeText = String(playerText || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 140);
  const prompt = safeText || (CALLER_TOPICS[topic]?.prompt) || 'Tell me a little more.';
  const resolvedTopic = topic && (topic in CALLER_TOPICS || ['reassure','unsafe','general'].includes(topic)) ? topic : classifyCallerMessage(prompt);
  call.dialogue.push({ speaker: 'agent', text: prompt, by: senderId });
  const prior = ai.asked[resolvedTopic] || 0;
  const response = makeCallerReply(call, resolvedTopic, prior, prompt);
  if (resolvedTopic in CALLER_TOPICS && !ai.revealed.includes(resolvedTopic)) ai.revealed.push(resolvedTopic);
  ai.asked[resolvedTopic] = prior + 1;
  ai.turns += 1;
  ai.memory.push({ intent: resolvedTopic, prompt: prompt.slice(0, 90), turn: ai.turns });
  if (ai.memory.length > 8) ai.memory = ai.memory.slice(-8);
  updateCallerConfidence(ai);
  ai.suggestion = getCallerSuggestion(ai);
  call.dialogue.push({ speaker: 'caller', text: response });
  if (call.dialogue.length > 16) call.dialogue = call.dialogue.slice(-16);
}

const UPGRADES = [
  { id: 'quiet-phones', icon: '☎', name: 'Quiet Phone Headsets', desc: 'A little less background noise. Start each shift with 20 extra seconds.', cost: 110 },
  { id: 'snack-drawer', icon: '🍪', name: 'Emergency Snack Drawer', desc: 'Team morale improves. Earn an extra $45 after each successful shift.', cost: 145 },
  { id: 'desk-fern', icon: '🌿', name: 'One (1) Office Fern', desc: 'The office feels calmer. Random office incidents are less annoying.', cost: 85 }
];

function safeName(value) {
  const clean = String(value || 'Scout').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 18);
  return clean || 'Scout';
}
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function randId() { return Math.random().toString(36).slice(2, 9); }
function shuffle(array) {
  const copy = array.map((item) => ({ ...item }));
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function makeCall(template) {
  const indexed = template.options.map((text, index) => ({ text, original: index }));
  const shuffled = shuffle(indexed);
  const personality = CALLER_PERSONALITIES[Math.floor(Math.random() * CALLER_PERSONALITIES.length)];
  return {
    id: randId(), icon: template.icon, type: template.type, title: template.title,
    caller: template.caller, role: template.role, quote: template.quote, clue: template.clue,
    options: shuffled.map((item) => item.text), correct: shuffled.findIndex((item) => item.original === template.correct),
    explain: template.explain, intel: CALLER_INTEL[template.title] || {},
    aiState: { personality: personality.id, trust: 42, stress: 58, clarity: 0, confidence: 0, patience: 65, asked: {}, revealed: [], turns: 0, memory: [], mood: 'UNCERTAIN' },
    dialogue: [], status: 'waiting', claimedBy: null
  };
}
function createShift(day) {
  const pool = shuffle(CALL_TEMPLATES).slice(0, 7);
  return {
    stage: 'shift', day, quota: Math.min(4 + Math.floor((day - 1) / 2), 6),
    solved: 0, missed: 0, handled: 0, cash: cashBank, seconds: 130 + (upgrades.includes('quiet-phones') ? 20 : 0),
    queue: pool.map(makeCall), activeCaseId: null, lastResult: null,
    eventTitle: 'Surprisingly calm.', eventText: 'Something will probably break soon.',
    nextIncidentAt: 37, incidentCount: 0, shiftPassed: false
  };
}
function currentName() {
  nameValue = safeName($('player-name-input')?.value || nameValue);
  localStorage.setItem('ccc-name', nameValue);
  return nameValue;
}
function showToast(message) {
  const toast = $('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastHandle);
  toastHandle = setTimeout(() => toast.classList.remove('show'), 2600);
}
function showScreen(name) {
  ['menu-screen', 'lobby-screen', 'game-screen', 'review-screen'].forEach((id) => $(id).classList.add('hidden'));
  const id = ({ menu: 'menu-screen', lobby: 'lobby-screen', game: 'game-screen', review: 'review-screen' })[name] || 'menu-screen';
  $(id).classList.remove('hidden');
}
function setMenuStatus(message) { $('menu-status').textContent = message; }
function setLobbyStatus(message) { $('lobby-status').textContent = message; }
function updatePlayerNameField() {
  const field = $('player-name-input');
  if (field) field.value = nameValue;
}

async function loadNetworkLibrary() {
  if (window.__cccTrystero) return window.__cccTrystero;
  const lib = await import('https://esm.run/trystero');
  window.__cccTrystero = lib;
  return lib;
}

async function createCrew() {
  currentName();
  setMenuStatus('CONNECTING TO THE CALL FLOOR…');
  try {
    await connectRoom(`crew-${randId()}${randId().slice(0, 2)}`, true);
    const invite = makeInviteUrl();
    try { await navigator.clipboard.writeText(invite); showToast('Invite link copied. Send it to your crew.'); }
    catch { showToast('Crew created. Copy the invite link from the lobby.'); }
  } catch (error) {
    console.error(error);
    setMenuStatus('ONLINE CONNECTION FAILED — SOLO MODE IS STILL AVAILABLE.');
    showToast('Could not connect. Try again or play solo.');
  }
}

async function joinCrew(code) {
  currentName();
  const cleanCode = String(code || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32);
  if (cleanCode.length < 4) { showToast('Enter a valid crew code.'); return; }
  setMenuStatus('FINDING YOUR CREW…');
  try { await connectRoom(cleanCode, false); }
  catch (error) {
    console.error(error);
    setMenuStatus('COULD NOT JOIN THAT CREW. CHECK THE CODE AND TRY AGAIN.');
    showToast('Could not join that crew.');
  }
}

async function connectRoom(code, host) {
  await disconnectRoom();
  localMode = false;
  isHost = host;
  roomCode = code;
  networkReady = false;
  chatMessages = [];
  const { joinRoom } = await loadNetworkLibrary();
  room = joinRoom({ appId: APP_ID, maxUsers: MAX_CREW }, roomCode);
  const self = await room.getSelf();
  myId = self.userId;
  intentAction = room.makeAction('crew-intent');
  snapshotAction = room.makeAction('crew-snapshot');
  chatAction = room.makeAction('crew-chat');

  intentAction.onMessage((data, meta) => {
    if (isHost) handleHostIntent(data, meta.userId);
  });
  snapshotAction.onMessage((data) => {
    if (isHost || !data || typeof data !== 'object') return;
    gameState = data;
    networkReady = true;
    if (helloHandle) { clearInterval(helloHandle); helloHandle = null; }
    renderFromState();
  });
  chatAction.onMessage((data) => {
    if (!data || !data.message) return;
    addChatMessage(data.name || 'Crewmate', data.message, false);
  });
  room.onUserJoin(({ userId }) => {
    if (isHost) {
      ensurePlayer(userId, 'Crewmate');
      broadcastState(userId);
      broadcastState();
    } else {
      sendIntent({ type: 'hello', name: nameValue });
    }
  });
  room.onUserLeave(({ userId }) => {
    if (isHost && gameState) {
      gameState.players = gameState.players.filter((player) => player.id !== userId);
      broadcastState();
    } else if (!isHost) {
      $('connection-label').textContent = 'CREW MEMBER LEFT';
    }
  });
  room.onError((error) => {
    console.warn('Multiplayer connection issue:', error);
    const label = $('connection-label');
    if (label) label.textContent = 'CONNECTION ISSUE';
  });

  if (host) {
    gameState = {
      stage: 'lobby', day: 1, quota: 4, solved: 0, missed: 0, handled: 0,
      cash: cashBank, seconds: 130, queue: [], activeCaseId: null, players: [],
      eventTitle: 'Waiting for the crew.', eventText: 'The phones are quiet. Suspicious.', upgrades: [...upgrades]
    };
    ensurePlayer(myId, nameValue);
    $('connection-label').textContent = 'ROOM OPEN';
    renderLobby();
  } else {
    gameState = {
      stage: 'lobby', day: 1, quota: 4, solved: 0, missed: 0, handled: 0,
      cash: cashBank, seconds: 130, queue: [], activeCaseId: null,
      players: [{ id: myId, name: nameValue, points: 0 }], upgrades: [...upgrades]
    };
    $('connection-label').textContent = 'FINDING HOST';
    renderLobby();
    sendIntent({ type: 'hello', name: nameValue });
    helloHandle = setInterval(() => {
      if (!networkReady) sendIntent({ type: 'hello', name: nameValue });
    }, 2200);
  }
}

async function disconnectRoom() {
  if (tickHandle) { clearInterval(tickHandle); tickHandle = null; }
  if (helloHandle) { clearInterval(helloHandle); helloHandle = null; }
  if (room) {
    try { await room.leave(); } catch (error) { console.warn(error); }
  }
  room = null; intentAction = null; snapshotAction = null; chatAction = null;
  roomCode = ''; networkReady = false;
}

function makeInviteUrl() {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('room', roomCode);
  return url.toString();
}
function ensurePlayer(id, name) {
  if (!gameState) return;
  let player = gameState.players.find((entry) => entry.id === id);
  if (!player) {
    if (gameState.players.length >= MAX_CREW) return;
    player = { id, name: safeName(name), points: 0 };
    gameState.players.push(player);
  } else if (name && name !== 'Crewmate') {
    player.name = safeName(name);
  }
}
function sendIntent(data) {
  if (localMode || isHost) {
    handleHostIntent(data, myId);
    renderFromState();
    return;
  }
  if (intentAction) intentAction.send(data).catch((error) => console.warn(error));
}
function broadcastState(target) {
  if (!gameState || !snapshotAction || !isHost) return;
  const snapshot = JSON.parse(JSON.stringify(gameState));
  if (target) snapshotAction.send(snapshot, { target }).catch((error) => console.warn(error));
  else snapshotAction.send(snapshot).catch((error) => console.warn(error));
}
function handleHostIntent(data, senderId) {
  if (!data || typeof data !== 'object' || !gameState) return;
  if (data.type === 'hello') {
    ensurePlayer(senderId, data.name || 'Crewmate');
    broadcastState();
    return;
  }
  if (data.type === 'chat') {
    return;
  }
  if (senderId !== myId && !gameState.players.some((player) => player.id === senderId)) return;
  if (data.type === 'claim') {
    if (gameState.stage !== 'shift' || gameState.activeCaseId) return;
    const call = gameState.queue.find((item) => item.id === data.caseId && item.status === 'waiting');
    if (!call) return;
    call.status = 'active';
    call.claimedBy = senderId;
    gameState.activeCaseId = call.id;
    gameState.lastResult = null;
    setEvent('Line connected.', `${call.caller} is waiting for help.`);
    broadcastState();
  } else if (data.type === 'talk') {
    if (gameState.stage !== 'shift') return;
    const call = gameState.queue.find((item) => item.id === gameState.activeCaseId);
    if (!call || call.status !== 'active' || call.claimedBy !== senderId) return;
    const typed = String(data.text || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 140);
    const topic = ['source', 'request', 'pressure', 'verification', 'context', 'reassure', 'unsafe', 'general'].includes(data.topic) ? data.topic : classifyCallerMessage(typed);
    if (!typed && !CALLER_TOPICS[topic] && topic !== 'reassure') return;
    processCallerTalk(call, senderId, topic, typed);
    setEvent('Caller AI updated.', `${call.caller} is ${String(call.aiState.mood || callerMood(call.aiState)).toLowerCase()}.`);
    broadcastState();
  } else if (data.type === 'answer') {
    if (gameState.stage !== 'shift') return;
    const call = gameState.queue.find((item) => item.id === gameState.activeCaseId);
    if (!call || call.status !== 'active' || call.claimedBy !== senderId) return;
    const selected = Number(data.choice);
    if (!Number.isInteger(selected) || selected < 0 || selected >= call.options.length) return;
    const correct = selected === call.correct;
    call.status = correct ? 'protected' : 'missed';
    gameState.handled += 1;
    const player = gameState.players.find((entry) => entry.id === senderId);
    const caseConfidence = Number(call.aiState?.confidence || 0);
    if (correct) {
      gameState.solved += 1;
      const evidenceBonus = caseConfidence >= 60 ? 5 : 0;
      gameState.cash += 20 + evidenceBonus;
      if (player) player.points += 100 + (caseConfidence >= 60 ? 25 : 0);
      const confidenceNote = caseConfidence >= 60 ? ` Strong work: the caller's adaptive AI remembers that your team gathered enough evidence (+$${evidenceBonus}, +25 XP).` : ' You can earn a small evidence bonus by asking follow-up questions before deciding.';
      gameState.lastResult = { correct: true, title: 'CALLER PROTECTED', explain: call.explain + confidenceNote, name: call.caller };
      setEvent('Nice save.', `${call.caller} has the right next step.`);
    } else {
      gameState.missed += 1;
      gameState.seconds = Math.max(0, gameState.seconds - (upgrades.includes('desk-fern') ? 5 : 9));
      if (player) player.points += 15;
      gameState.lastResult = { correct: false, title: 'NOT QUITE', explain: call.explain, name: call.caller };
      setEvent('A learning moment.', 'The crew lost a little time. Keep your cool.');
    }
    gameState.activeCaseId = null;
    if (gameState.solved >= gameState.quota && !gameState.bonusNotice) {
      gameState.bonusNotice = true;
      gameState.lastResult.explain += ' Daily target reached! Extra calls are bonus points.';
    }
    if (gameState.queue.every((item) => item.status === 'protected' || item.status === 'missed') || gameState.seconds <= 0) {
      finishShift();
    } else {
      broadcastState();
    }
  } else if (data.type === 'start' && isHost && gameState.stage === 'lobby') {
    beginShift(1);
  } else if (data.type === 'next' && isHost && gameState.stage === 'review') {
    beginShift(gameState.day + 1);
  } else if (data.type === 'buy' && isHost && gameState.stage === 'review') {
    buyUpgrade(data.id);
  }
}

function setEvent(title, text) {
  gameState.eventTitle = title;
  gameState.eventText = text;
}
function startSolo() {
  bootOffice3D();
  disconnectRoom();
  localMode = true;
  isHost = true;
  myId = 'solo';
  chatMessages = [];
  gameState = {
    stage: 'lobby', day: 1, quota: 4, solved: 0, missed: 0, handled: 0, cash: cashBank,
    seconds: 130, queue: [], activeCaseId: null, players: [{ id: myId, name: currentName(), points: 0 }],
    upgrades: [...upgrades]
  };
  beginShift(1);
}
function beginShift(day) {
  bootOffice3D();
  const players = gameState.players || [{ id: myId, name: nameValue, points: 0 }];
  const oldCash = Number(gameState.cash ?? cashBank);
  const newState = createShift(day);
  newState.cash = oldCash;
  newState.players = players;
  newState.upgrades = [...upgrades];
  gameState = newState;
  chatMessages = [];
  showScreen('game');
  $('mode-label').textContent = localMode ? 'SOLO SHIFT' : `CREW ROOM · ${roomCode.toUpperCase()}`;
  if (tickHandle) clearInterval(tickHandle);
  tickHandle = setInterval(() => {
    if (!gameState || gameState.stage !== 'shift' || !isHost) return;
    gameState.seconds = Math.max(0, gameState.seconds - 1);
    if (gameState.seconds === 0) finishShift();
    else {
      if (gameState.seconds === gameState.nextIncidentAt) triggerIncident();
      renderGame();
      if (!localMode) broadcastState();
    }
  }, 1000);
  renderGame();
  if (!localMode) broadcastState();
}
function triggerIncident() {
  const incidents = [
    ['PRINTER JAM', 'The printer has eaten a 40-page document. Everyone is pretending not to notice.'],
    ['COFFEE SPILL', 'Someone has spilled coffee near the stationery. The office smells expensive.'],
    ['BOSS WALK-BY', 'The boss is doing a lap. Try to look like you understand the spreadsheet.'],
    ['PHONE LINE ECHO', 'One phone has developed a mysterious echo. Technology is amazing.']
  ];
  const incident = incidents[Math.floor(Math.random() * incidents.length)];
  gameState.incidentCount += 1;
  setEvent(incident[0], incident[1]);
  if (gameState.incidentCount === 1) gameState.seconds = Math.max(0, gameState.seconds - (upgrades.includes('desk-fern') ? 2 : 5));
  gameState.nextIncidentAt = Math.max(9, gameState.seconds - 34);
  if (gameState.seconds <= 0) finishShift();
}
function finishShift() {
  if (!gameState || gameState.stage !== 'shift') return;
  if (tickHandle) { clearInterval(tickHandle); tickHandle = null; }
  gameState.stage = 'review';
  gameState.shiftPassed = gameState.solved >= gameState.quota;
  const earned = gameState.shiftPassed ? 100 + gameState.solved * 12 + (upgrades.includes('snack-drawer') ? 45 : 0) : 30 + gameState.solved * 10;
  gameState.cash += earned;
  cashBank = gameState.cash;
  localStorage.setItem('ccc-cash', String(cashBank));
  setEvent(gameState.shiftPassed ? 'Quota cleared.' : 'The boss wants a word.', gameState.shiftPassed ? 'Good work, crew. The office lives another day.' : 'Not every call went perfectly. The next shift is another chance.');
  broadcastState();
  renderReview();
}
function buyUpgrade(id) {
  const item = UPGRADES.find((upgrade) => upgrade.id === id);
  if (!item || upgrades.includes(id) || gameState.cash < item.cost) return;
  gameState.cash -= item.cost;
  cashBank = gameState.cash;
  upgrades.push(id);
  localStorage.setItem('ccc-cash', String(cashBank));
  localStorage.setItem('ccc-upgrades', JSON.stringify(upgrades));
  gameState.upgrades = [...upgrades];
  broadcastState();
  renderReview();
  showToast(`${item.name} purchased.`);
}

function renderFromState() {
  if (!gameState) return;
  if (gameState.stage === 'lobby') renderLobby();
  else if (gameState.stage === 'shift') renderGame();
  else if (gameState.stage === 'review') renderReview();
}
function renderLobby() {
  showScreen('lobby');
  $('room-code-display').textContent = roomCode.toUpperCase() || 'SOLO';
  $('connection-label').textContent = localMode ? 'SOLO MODE' : (networkReady || isHost ? 'ROOM OPEN' : 'FINDING HOST');
  const players = gameState?.players || [];
  $('crew-count').textContent = `${players.length} / ${MAX_CREW}`;
  $('crew-list').innerHTML = Array.from({ length: MAX_CREW }, (_, index) => {
    const player = players[index];
    if (!player) return `<div class="crew-slot empty"><div class="avatar">·</div><div><div class="crew-name">Open desk</div><small>WAITING FOR A CREW MEMBER</small></div></div>`;
    return `<div class="crew-slot"><div class="avatar">${escapeHTML((player.name || '?').slice(0, 1).toUpperCase())}</div><div><div class="crew-name">${escapeHTML(player.name)}</div><small>${player.id === myId ? 'YOU' : 'ON THE FLOOR'}</small></div>${player.id === myId && isHost ? '<span class="host-tag">HOST</span>' : ''}</div>`;
  }).join('');
  $('start-shift-btn').disabled = !isHost && !localMode;
  $('start-shift-btn').textContent = isHost ? 'START THE SHIFT →' : 'WAITING FOR HOST…';
  $('copy-invite-btn').style.display = localMode ? 'none' : 'inline-flex';
  $('lobby-status').textContent = localMode ? 'SOLO TRAINING SHIFT' : (isHost ? 'SHARE THE INVITE LINK WITH YOUR FRIENDS' : 'CONNECTED TO THE ROOM — WAITING FOR THE HOST');
}
function renderGame() {
  showScreen('game');
  bootOffice3D();
  updateOffice3DState();
  if (!gameState) return;
  $('day-value').textContent = String(gameState.day).padStart(2, '0');
  $('quota-value').textContent = `${gameState.solved} / ${gameState.quota}`;
  $('cash-value').textContent = `$${gameState.cash}`;
  const mins = Math.floor(gameState.seconds / 60);
  const secs = gameState.seconds % 60;
  $('timer-value').textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  $('timer-value').style.color = gameState.seconds <= 25 ? 'var(--red)' : '';
  const waiting = gameState.queue.filter((call) => call.status === 'waiting');
  $('queue-count').textContent = String(waiting.length).padStart(2, '0');
  $('queue-open-count').textContent = `${waiting.length} WAITING`;
  $('queue-list').innerHTML = gameState.queue.map((call) => {
    const stateLabel = call.status === 'protected' ? 'PROTECTED' : call.status === 'missed' ? 'CLOSED' : call.status === 'active' ? 'ON CALL' : 'WAITING';
    const assigned = call.status === 'active' ? gameState.players.find((player) => player.id === call.claimedBy)?.name || 'CREW' : '';
    return `<button class="call-row ${call.status === 'active' ? 'selected' : ''} ${call.status === 'protected' || call.status === 'missed' ? 'done' : ''}" data-call-id="${escapeHTML(call.id)}" ${call.status !== 'waiting' || gameState.activeCaseId ? 'disabled' : ''}><div class="call-avatar">${call.icon}</div><div class="call-meta"><b>${escapeHTML(call.title)}</b><small>${escapeHTML(call.type)}</small></div><span class="call-tag">${call.status === 'active' ? escapeHTML(assigned.toUpperCase()) : stateLabel}</span></button>`;
  }).join('');
  document.querySelectorAll('[data-call-id]').forEach((button) => button.addEventListener('click', () => sendIntent({ type: 'claim', caseId: button.dataset.callId })));
  const active = gameState.queue.find((call) => call.id === gameState.activeCaseId);
  if (active) renderActiveCall(active);
  else if (gameState.lastResult) renderLastResult(gameState.lastResult);
  else renderWaitingPanel();
  $('game-crew-list').innerHTML = (gameState.players || []).map((player) => `<div class="game-crew-item"><div class="avatar">${escapeHTML((player.name || '?').slice(0, 1).toUpperCase())}</div><div><b>${escapeHTML(player.name)}${player.id === myId ? ' (YOU)' : ''}</b><small>${player.id === myId && isHost ? 'SHIFT MANAGER' : 'CALL SUPPORT'}</small></div><span class="player-points">${player.points || 0} XP</span></div>`).join('');
  $('event-title').textContent = gameState.eventTitle || 'All quiet.';
  $('event-subtitle').textContent = gameState.eventText || 'For now.';
  $('mode-label').textContent = localMode ? 'SOLO SHIFT' : `CREW ROOM · ${roomCode.toUpperCase()}`;
}
function renderWaitingPanel() {
  const hasWaiting = gameState.queue.some((call) => call.status === 'waiting');
  $('work-content').innerHTML = `
    <div class="work-head"><div><span class="call-type">${hasWaiting ? 'READY FOR THE NEXT CALL' : 'SWITCHBOARD CLEAR'}</span><h2 class="caller-name">${hasWaiting ? 'Pick up a line.' : 'No more callers.'}</h2><div class="caller-detail">${hasWaiting ? 'Choose an incoming caller from the switchboard.' : 'The team has handled every call in this shift.'}</div></div><span class="urgency">${hasWaiting ? 'NEW CALLS' : 'SHIFT WRAP-UP'}</span></div>
    <div class="caller-bubble"><div class="caller-quote">${hasWaiting ? '“Hello? Is anyone there? I have a message that seems a little strange…”' : '“Thanks for helping everyone today. I am going to put my phone on silent.”'}</div></div>
    <div class="clue-strip"><span>✳</span><div>Work together. Check the details, ignore the pressure, and help callers choose safe next steps.</div></div>
    <div class="call-controls"><span class="claim-note">${hasWaiting ? 'SELECT A CALL TO ANSWER' : 'SHIFT COMPLETE'}</span>${isHost || localMode ? `<button class="btn btn-primary btn-small" id="take-next-btn" ${hasWaiting ? '' : 'disabled'}>PICK A CALL →</button>` : '<span class="claim-note">WAITING FOR CREW ACTIVITY</span>'}</div>`;
  const btn = $('take-next-btn');
  if (btn) btn.addEventListener('click', () => {
    const next = gameState.queue.find((call) => call.status === 'waiting');
    if (next) sendIntent({ type: 'claim', caseId: next.id });
  });
}
function renderActiveCall(call) {
  const handler = gameState.players.find((player) => player.id === call.claimedBy)?.name || 'A CREW MEMBER';
  const canAnswer = call.claimedBy === myId;
  const ai = call.aiState || { personality: 'calm', trust: 42, stress: 58, confidence: 0, revealed: [], mood: 'UNCERTAIN' };
  const personality = CALLER_PERSONALITIES.find((item) => item.id === ai.personality) || CALLER_PERSONALITIES[5];
  const revealed = (ai.revealed || []).map((key) => CALLER_TOPICS[key]?.label).filter(Boolean);
  const mood = callerMood(ai);
  const dialogue = (call.dialogue || []).map((line) => `<div class="ai-line ${line.speaker === 'agent' ? 'agent' : 'caller'}"><small>${line.speaker === 'agent' ? 'YOU' : escapeHTML(call.caller.toUpperCase())}</small><p>${escapeHTML(line.text)}</p></div>`).join('');
  const intelNote = revealed.length
    ? `CONFIRMED DETAILS: ${revealed.map(escapeHTML).join(' · ')}${revealed.length >= 3 ? ` · CASE INSIGHT: ${escapeHTML(call.clue)}` : ''}`
    : 'NO DETAILS VERIFIED YET: ask follow-up questions. The caller remembers what you have already asked.';
  $('work-content').innerHTML = `
    <div class="work-head"><div><span class="call-type">${escapeHTML(call.type)} · INCOMING</span><h2 class="caller-name">${escapeHTML(call.caller)}</h2><div class="caller-detail">${escapeHTML(call.role)}</div></div><span class="urgency">${canAnswer ? 'YOUR CALL' : `WITH ${escapeHTML(handler.toUpperCase())}`}</span></div>
    <div class="caller-bubble"><div class="caller-quote">“${escapeHTML(call.quote)}”</div></div>
    <div class="ai-console">
      <div class="ai-console-head"><span class="ai-title">✳ CALLER AI · LIVE CONVERSATION</span><span class="ai-personality">${escapeHTML(personality.label)} · ${escapeHTML(mood)}</span></div>
      <div class="ai-meters">
        <div class="ai-meter"><div><span>TRUST</span><b>${Math.round(ai.trust || 0)}%</b></div><div class="ai-track"><i class="trust-fill" style="width:${clampNumber(ai.trust || 0, 0, 100)}%"></i></div></div>
        <div class="ai-meter"><div><span>STRESS</span><b>${Math.round(ai.stress || 0)}%</b></div><div class="ai-track"><i class="stress-fill" style="width:${clampNumber(ai.stress || 0, 0, 100)}%"></i></div></div>
        <div class="ai-meter"><div><span>CASE CONFIDENCE</span><b>${Math.round(ai.confidence || 0)}%</b></div><div class="ai-track"><i class="confidence-fill" style="width:${clampNumber(ai.confidence || 0, 0, 100)}%"></i></div></div>
      </div>
      <div class="ai-dialogue" aria-live="polite">${dialogue || '<div class="ai-empty">The caller is waiting. Ask a useful question or reassure them before making a decision.</div>'}</div>
      <div class="ai-prompt-heading"><b>ASK A FOLLOW-UP</b><span>${canAnswer ? `MEMORY ${ai.turns || 0} TURNS · ${ai.revealed?.length || 0}/5 FACTS FOUND` : `${escapeHTML(handler)} IS TALKING TO THE CALLER`}</span></div>
      <div class="ai-suggestion">${escapeHTML(ai.suggestion || getCallerSuggestion(ai))}</div>
      <div class="ai-prompts">
        ${Object.entries(CALLER_TOPICS).map(([key, item]) => `<button type="button" class="ai-prompt" data-talk-topic="${key}" ${canAnswer ? '' : 'disabled'}>${escapeHTML(item.prompt)}</button>`).join('')}
        <button type="button" class="ai-prompt reassure" data-talk-topic="reassure" ${canAnswer ? '' : 'disabled'}>Reassure the caller</button>
      </div>
      <form class="ai-chat-form" id="caller-chat-form"><input id="caller-message-input" maxlength="140" placeholder="Talk naturally to the caller…" autocomplete="off" ${canAnswer ? '' : 'disabled'} /><button type="submit" ${canAnswer ? '' : 'disabled'}>SEND ↗</button></form>
    </div>
    <div class="clue-strip"><span>✳</span><div><b>CASE INTELLIGENCE:</b> ${intelNote}</div></div>
    <div class="answer-heading"><b>What should ${escapeHTML(call.caller.split(' ')[0])} do?</b><small>CHOOSE ONE RESPONSE</small></div>
    <div class="answer-grid">${call.options.map((option, index) => `<button class="answer-btn" data-choice="${index}" ${canAnswer ? '' : 'disabled'}><span class="answer-key">${String.fromCharCode(65 + index)}</span><span>${escapeHTML(option)}</span></button>`).join('')}</div>
    <div class="call-controls"><span class="claim-note">${canAnswer ? 'YOU ARE HANDLING THIS CALL' : `${escapeHTML(handler)} IS HANDLING THIS CALL · DISCUSS IN CHAT`}</span><span class="claim-note">CASE ${String(gameState.handled + 1).padStart(2, '0')}</span></div>`;

  document.querySelectorAll('[data-talk-topic]').forEach((button) => button.addEventListener('click', () => {
    sendIntent({ type: 'talk', topic: button.dataset.talkTopic, text: '' });
  }));
  const talkForm = $('caller-chat-form');
  if (talkForm) talkForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const field = $('caller-message-input');
    const text = field?.value.trim();
    if (text) sendIntent({ type: 'talk', topic: classifyCallerMessage(text), text });
  });
  document.querySelectorAll('[data-choice]').forEach((button) => button.addEventListener('click', () => sendIntent({ type: 'answer', choice: Number(button.dataset.choice) })));
}
function renderLastResult(result) {
  $('work-content').innerHTML = `
    <div class="work-head"><div><span class="call-type">SHIFT FEEDBACK</span><h2 class="caller-name">${escapeHTML(result.title)}</h2><div class="caller-detail">${escapeHTML(result.name)} · call closed</div></div><span class="urgency">${result.correct ? 'GOOD WORK' : 'TRY AGAIN'}</span></div>
    <div class="answer-feedback ${result.correct ? 'good' : 'bad'}"><b>${result.correct ? '✓ Caller protected.' : '↻ Not quite.'}</b><br>${escapeHTML(result.explain)}</div>
    <div class="caller-bubble"><div class="caller-quote">${result.correct ? '“Thank you! I will check through the official app instead.”' : '“Thanks for explaining. I will pause and check through an official contact.”'}</div></div>
    <div class="clue-strip"><span>✳</span><div>${gameState.solved >= gameState.quota ? 'DAILY QUOTA REACHED. Every extra correct answer adds to the crew score.' : `The team has protected ${gameState.solved} of ${gameState.quota} callers needed for the daily quota.`}</div></div>
    <div class="call-controls"><span class="claim-note">${gameState.queue.some((call) => call.status === 'waiting') ? 'MORE CALLS ARE WAITING' : 'NO MORE CALLS IN THE QUEUE'}</span><button class="btn btn-primary btn-small" id="continue-calls-btn">NEXT CALL →</button></div>`;
  $('continue-calls-btn').addEventListener('click', () => {
    const next = gameState.queue.find((call) => call.status === 'waiting');
    if (next) sendIntent({ type: 'claim', caseId: next.id });
    else if (isHost || localMode) finishShift();
  });
}
function renderReview() {
  showScreen('review');
  if (!gameState) return;
  const passed = !!gameState.shiftPassed;
  $('review-stamp').textContent = passed ? 'QUOTA CLEARED ✓' : 'PERFORMANCE REVIEW';
  $('review-stamp').style.background = passed ? '#303c32' : '#49342f';
  $('review-stamp').style.color = passed ? 'var(--lime)' : '#ffad7e';
  $('review-title').textContent = passed ? 'You survived the shift.' : 'The boss noticed.';
  $('review-copy').textContent = passed ? 'A surprisingly productive day. The phones are finally quiet.' : 'A few calls slipped through. The boss has printed a spreadsheet about it.';
  $('review-protected').textContent = gameState.solved;
  $('review-target').textContent = `${gameState.solved} / ${gameState.quota}`;
  $('review-cash').textContent = `$${gameState.cash}`;
  const ownedUpgrades = gameState.upgrades || upgrades;
  $('upgrade-grid').innerHTML = UPGRADES.map((item) => {
    const bought = ownedUpgrades.includes(item.id);
    const affordable = gameState.cash >= item.cost;
    return `<div class="upgrade-card"><div class="upgrade-icon">${item.icon}</div><b>${escapeHTML(item.name)}</b><p>${escapeHTML(item.desc)}</p><span class="upgrade-cost">$${item.cost}</span><button data-upgrade="${item.id}" ${bought || !affordable || !isHost && !localMode ? 'disabled' : ''}>${bought ? 'INSTALLED ✓' : affordable ? 'BUY UPGRADE' : 'NOT ENOUGH CASH'}</button></div>`;
  }).join('');
  document.querySelectorAll('[data-upgrade]').forEach((button) => button.addEventListener('click', () => sendIntent({ type: 'buy', id: button.dataset.upgrade })));
  $('next-shift-btn').disabled = !isHost && !localMode;
  $('next-shift-btn').textContent = isHost ? 'NEXT SHIFT →' : 'WAITING FOR HOST…';
  $('review-status').textContent = isHost ? 'THE BOSS IS WATCHING THE NUMBERS.' : 'ONLY THE HOST CAN START THE NEXT SHIFT.';
}

function addChatMessage(name, message, mine) {
  const clean = String(message || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 120);
  if (!clean) return;
  chatMessages.push({ name: safeName(name), message: clean, mine, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
  if (chatMessages.length > 35) chatMessages = chatMessages.slice(-35);
  renderChat();
}
function renderChat() {
  const log = $('chat-log');
  log.innerHTML = `<div class="system-chat">Crew channel · keep personal information out of chat.</div>` + chatMessages.map((item) => `<div class="chat-message"><b>${escapeHTML(item.name)}</b>${escapeHTML(item.message)}<small>${escapeHTML(item.at)}</small></div>`).join('');
  log.scrollTop = log.scrollHeight;
}
function sendChat(message) {
  const clean = String(message || '').trim().slice(0, 120);
  if (!clean) return;
  addChatMessage(nameValue, clean, true);
  if (!localMode && chatAction) chatAction.send({ name: nameValue, message: clean }).catch((error) => console.warn(error));
}

// Lightweight Three.js office diorama. It is loaded dynamically so the 2D game
// still opens if a CDN is unavailable; the 3D scene is decorative, draggable and responsive.
let office3D = null;
let office3DLoading = false;
let office3DFailed = false;
let office3DFrame = 0;
async function bootOffice3D() {
  const canvas = $('office-3d-canvas');
  const host = $('office-3d-stage');
  if (!canvas || !host || office3D || office3DLoading || office3DFailed) return;
  office3DLoading = true;
  try {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x18242b);
    scene.fog = new THREE.Fog(0x18242b, 13, 29);
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 80);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const mats = {};
    const mat = (key, color, roughness = .82, metalness = 0, extra = {}) => mats[key] = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    mat('floor', 0x303a3a); mat('wall', 0x27363b); mat('dark', 0x151f24); mat('wood', 0x655542); mat('woodLight', 0x8a7356);
    mat('metal', 0x56636a, .38, .65); mat('seat', 0x2b3b3d); mat('screen', 0x102a2c, .3, .05, { emissive: 0x1c7160, emissiveIntensity: .65 });
    mat('screenAmber', 0x352b21, .3, .05, { emissive: 0xa95d2d, emissiveIntensity: .6 }); mat('lime', 0xc7ed73, .35, .05, { emissive: 0x718b35, emissiveIntensity: .55 });
    mat('plant', 0x517d59); mat('skin', 0xb98165); mat('shirtA', 0x9a704f); mat('shirtB', 0x446b70); mat('pants', 0x29333b); mat('ceramic', 0xd1c4a8); mat('glass', 0x294856, .24, .15, { transparent: true, opacity: .7 });
    const box = (w,h,d, material, x,y,z, shadows = true) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material); mesh.position.set(x,y,z); mesh.castShadow = shadows; mesh.receiveShadow = true; scene.add(mesh); return mesh; };
    const cyl = (rt,rb,h, material,x,y,z, sides=12) => { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,sides),material); mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; scene.add(mesh); return mesh; };
    const sphere = (r, material,x,y,z, seg=12) => { const mesh = new THREE.Mesh(new THREE.SphereGeometry(r,seg,Math.max(8,seg-2)),material); mesh.position.set(x,y,z); mesh.castShadow=true; scene.add(mesh); return mesh; };
    const group = (x=0,y=0,z=0) => { const g = new THREE.Group(); g.position.set(x,y,z); scene.add(g); return g; };
    const ambient = new THREE.HemisphereLight(0x9bb3b4, 0x27221c, 1.15); scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffd4a6, 2.1); keyLight.position.set(-4,8,5); keyLight.castShadow = true; keyLight.shadow.mapSize.set(1024,1024); scene.add(keyLight);
    const coolLight = new THREE.PointLight(0x5caeac, 25, 13); coolLight.position.set(5,4,-3); scene.add(coolLight);
    const lamp = new THREE.PointLight(0xffa86e, 17, 8); lamp.position.set(-1,3,1); scene.add(lamp);

    // Room shell and distant night skyline.
    box(18,.35,14,mats.floor,0,-.2,0); box(18,5,.32,mats.wall,0,2.3,-6.8); box(.32,5,14,mats.wall,-8.8,2.3,0); box(.32,5,14,mats.wall,8.8,2.3,0);
    box(18,.16,.32,mats.wood,0,.15,-6.55); box(.16,.16,14,mats.wood,-8.6,.15,0); box(.16,.16,14,mats.wood,8.6,.15,0);
    for (let i=0;i<13;i++) {
      const h=1.2+((i*37)%9)*.36, x=-8.1+i*1.32;
      const building=box(.9,h,.24,new THREE.MeshStandardMaterial({color:0x263744,emissive:0x162a34,emissiveIntensity:.55}),x,.3+h/2,-6.45,false);
      for(let r=0;r<Math.floor(h/.42);r++) for(let c=0;c<2;c++) if((i*7+r*3+c)%4!==0) box(.12,.12,.025,(r+c+i)%3===0?mats.lime:mats.screenAmber,x-.23+c*.42,.45+r*.42,-6.29,false);
    }
    // Wide blue-tinted office windows.
    for(let i=0;i<3;i++){ const x=-4.8+i*4.8; box(3.9,2.15,.12,mats.glass,x,3.05,-6.52,false); box(.07,2.35,.1,mats.metal,x,3.05,-6.42,false); box(3.95,.07,.1,mats.metal,x,3.05,-6.42,false); box(3.95,.07,.1,mats.metal,x,2.0,-6.42,false); box(.07,2.25,.1,mats.metal,x-1.3,3.05,-6.42,false); box(.07,2.25,.1,mats.metal,x+1.3,3.05,-6.42,false); }

    function makeMonitor(parent,x,y,z,screenMat=mats.screen,scale=1){
      const g=group(); parent.add(g); g.position.set(x,y,z);
      const frame=new THREE.Mesh(new THREE.BoxGeometry(1.35*scale,.83*scale,.1*scale),mats.dark); frame.position.y=.55*scale; g.add(frame);
      const panel=new THREE.Mesh(new THREE.BoxGeometry(1.2*scale,.68*scale,.022*scale),screenMat); panel.position.set(0,.56*scale,.063*scale); g.add(panel);
      const stand=new THREE.Mesh(new THREE.BoxGeometry(.11*scale,.31*scale,.11*scale),mats.metal); stand.position.set(0,.12*scale,0); g.add(stand);
      const foot=new THREE.Mesh(new THREE.BoxGeometry(.5*scale,.055*scale,.3*scale),mats.metal); foot.position.set(0,-.04*scale,.04*scale); g.add(foot);
      for(let i=0;i<4;i++){ const line=new THREE.Mesh(new THREE.BoxGeometry((.42-i*.05)*scale,.025*scale,.015*scale),i===0?mats.lime:mats.metal); line.position.set(-.2*scale,.78*scale-i*.12*scale,.08*scale); g.add(line); }
      return g;
    }
    function makeDesk(x,z,rot=0,central=false){
      const g=group(x,0,z); g.rotation.y=rot;
      const width=central?4.5:3.3, depth=central?1.6:1.35;
      const top=box(width,.16,depth,mats.wood,0,1.35,0); top.parent.remove(top); g.add(top); top.position.set(0,1.35,0);
      for(const lx of [-width/2+.14,width/2-.14]) for(const lz of [-depth/2+.14,depth/2-.14]){ const leg=new THREE.Mesh(new THREE.BoxGeometry(.1,1.27,.1),mats.metal);leg.position.set(lx,.68,lz);leg.castShadow=true;g.add(leg); }
      const monitorGroup=group(0,1.44,-.28);g.add(monitorGroup);makeMonitor(monitorGroup,central?-.76:0,0,0,central?mats.screen:mats.screenAmber,central?1.05:.78);
      if(central) makeMonitor(monitorGroup,.77,0,-.05,mats.screenAmber,.82);
      const keyboard=box(.78,.045,.28,mats.dark,0,1.46,.44,false);g.add(keyboard); keyboard.position.set(0,1.46,.44);
      for(let i=0;i<3;i++){const key=box(.62,.012,.025,mats.metal,0,1.49,.36+i*.065,false);g.add(key);key.position.set(0,1.49,.36+i*.065);}
      const phone=box(.36,.12,.28,mats.dark,width/2-.5,1.48,.3);g.add(phone);phone.position.set(width/2-.5,1.48,.3);
      const handset=box(.3,.07,.1,mats.metal,width/2-.5,1.58,.3);g.add(handset);handset.position.set(width/2-.5,1.58,.3);
      const cup=cyl(.14,.16,.28,mats.ceramic,-width/2+.42,1.56,.38);g.add(cup);cup.position.set(-width/2+.42,1.56,.38);
      const handle=new THREE.Mesh(new THREE.TorusGeometry(.11,.025,6,12,Math.PI),mats.ceramic);handle.position.set(-width/2+.27,1.56,.38);handle.rotation.z=Math.PI/2;g.add(handle);
      // Office chair behind each desk.
      const chair=group(0,0,1.2);g.add(chair);
      const seat=box(.82,.16,.78,mats.seat,0,.68,0);chair.add(seat);seat.position.set(0,.68,0);
      const back=box(.82,.92,.14,mats.seat,0,1.2,-.28);chair.add(back);back.position.set(0,1.2,-.28);
      const stem=cyl(.07,.07,.56,mats.metal,0,.3,.08);chair.add(stem);stem.position.set(0,.3,.08);
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const spoke=box(.52,.055,.09,mats.metal,Math.cos(a)*.24,.09,.08+Math.sin(a)*.24);chair.add(spoke);spoke.position.set(Math.cos(a)*.24,.09,.08+Math.sin(a)*.24);}
      return g;
    }
    function makePerson(x,z,shirtMat,rot=0){
      const p=group(x,0,z);p.rotation.y=rot;
      const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.62,3,7),shirtMat);torso.position.y=1.08;torso.castShadow=true;p.add(torso);
      const head=new THREE.Mesh(new THREE.SphereGeometry(.23,10,8),mats.skin);head.position.set(0,1.72,.02);head.castShadow=true;p.add(head);
      const hair=new THREE.Mesh(new THREE.SphereGeometry(.235,10,6,0,Math.PI*2,0,Math.PI*.5),mats.dark);hair.position.set(0,1.77,.015);p.add(hair);
      for(const side of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.42,3,6),shirtMat);arm.position.set(side*.34,1.1,.12);arm.rotation.x=-.55;arm.rotation.z=side*.15;arm.castShadow=true;p.add(arm);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.52,3,6),mats.pants);leg.position.set(side*.14,.42,0);leg.castShadow=true;p.add(leg);}
      return p;
    }
    makeDesk(0,-.3,0,true); makeDesk(-5,-1.5,.23,false); makeDesk(5,-1.5,-.23,false); makeDesk(-5,-4.1,.2,false); makeDesk(5,-4.1,-.2,false);
    makePerson(-4.8,.3,mats.shirtA,.08);makePerson(5.1,.3,mats.shirtB,-.12);
    // Foliage, water cooler, filing cabinets and hanging lights.
    const plantPot=cyl(.23,.28,.38,mats.woodLight,-7,.2,-3.2);for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.12,.82,5),mats.plant);leaf.position.set(-7+Math.cos(i*6.28/7)*.2,.75,-3.2+Math.sin(i*6.28/7)*.2);leaf.rotation.z=(i-3)*.14;leaf.castShadow=true;scene.add(leaf);}
    box(.8,1.45,.7,mats.metal,7.6,.7,-4.7);for(let i=0;i<3;i++)box(.7,.025,.64,mats.dark,7.6,1.1+i*.38,-4.32,false);
    cyl(.32,.34,1.65,mats.glass,-7.5,.9,2.4);cyl(.34,.34,.12,mats.metal,-7.5,1.75,2.4);
    for(let i=0;i<3;i++){cyl(.16,.16,.08,mats.dark,-4+i*4,4.85,-.8);const bulb=new THREE.PointLight(0xffcf9a,11,7);bulb.position.set(-4+i*4,4.2,-.8);scene.add(bulb);}
    // A soft, floating call beacon over the central workstation.
    const beacon=group(0,2.55,.2);const beaconRing=new THREE.Mesh(new THREE.TorusGeometry(.52,.035,8,32),mats.lime);beaconRing.rotation.x=Math.PI/2;beacon.add(beaconRing);
    const beaconCore=new THREE.Mesh(new THREE.OctahedronGeometry(.17,0),mats.lime);beaconCore.position.y=.1;beacon.add(beaconCore);
    const beaconLight=new THREE.PointLight(0xa9df76,0,5);beaconLight.position.set(0,.3,0);beacon.add(beaconLight);

    let targetYaw=.06, yaw=.06, targetPitch=.25, pitch=.25, targetZoom=13.4, zoom=13.4, dragging=false, lastX=0,lastY=0;
    const target=new THREE.Vector3(0,1.4,-.5);
    function positionCamera(){const cp=Math.cos(pitch);camera.position.set(target.x+Math.sin(yaw)*zoom*cp,target.y+Math.sin(pitch)*zoom,target.z+Math.cos(yaw)*zoom*cp);camera.lookAt(target);}
    positionCamera();
    const onDown=(e)=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture?.(e.pointerId);};
    const onMove=(e)=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;targetYaw-=dx*.006;targetPitch=clampNumber(targetPitch+dy*.003,-.02,.72);};
    const onUp=()=>{dragging=false;};
    const onWheel=(e)=>{e.preventDefault();targetZoom=clampNumber(targetZoom+e.deltaY*.009,9,19);};
    canvas.addEventListener('pointerdown',onDown);window.addEventListener('pointermove',onMove);window.addEventListener('pointerup',onUp);canvas.addEventListener('wheel',onWheel,{passive:false});
    const resize=()=>{const rect=host.getBoundingClientRect();if(!rect.width||!rect.height)return;camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();renderer.setSize(rect.width,rect.height,false);};
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    let running=true; let lastRender=0;
    const render=(time=0)=>{if(!running)return;office3DFrame=requestAnimationFrame(render);if(time-lastRender<30)return;lastRender=time;yaw+=(targetYaw-yaw)*.055;pitch+=(targetPitch-pitch)*.055;zoom+=(targetZoom-zoom)*.06;positionCamera();beacon.rotation.y+=.014;beacon.position.y=2.55+Math.sin(time*.0016)*.08;beaconRing.material=mats.lime;renderer.render(scene,camera);};
    office3D={THREE,scene,renderer,camera,beacon,beaconLight,observer,resize,stop:()=>{running=false;cancelAnimationFrame(office3DFrame);observer.disconnect();renderer.dispose();}};
    office3DLoading = false;
    render();
  } catch (error) {
    office3DLoading = false;
    office3DFailed = true;
    console.warn('3D office could not load:',error);
    host.classList.add('scene-fallback');
    const status=$('scene-status');if(status)status.textContent='OFFICE FLOOR · 3D VIEW UNAVAILABLE';
  }
}
function updateOffice3DState() {
  if (!office3D || !gameState) return;
  const active=gameState.queue?.find((call)=>call.id===gameState.activeCaseId);
  const beacon=office3D.beacon;
  if (active) {
    office3D.beaconLight.intensity=2.4;
    const status=$('scene-status');if(status)status.textContent=`LIVE CALL · ${active.caller.toUpperCase()}`;
    const sub=$('scene-substatus');if(sub)sub.textContent='Central desk connected. Caller AI is listening.';
  } else {
    office3D.beaconLight.intensity=.25;
    const status=$('scene-status');if(status)status.textContent=`NIGHT SHIFT · DAY ${String(gameState.day||1).padStart(2,'0')}`;
    const sub=$('scene-substatus');if(sub)sub.textContent=gameState.stage==='review'?'Shift report ready. The night crew made it.':'All desks operational. Probably.';
  }
}

$('create-room-btn').addEventListener('click', createCrew);
$('solo-btn').addEventListener('click', startSolo);
$('join-room-btn').addEventListener('click', () => joinCrew($('join-code-input').value));
$('join-code-input').addEventListener('keydown', (event) => { if (event.key === 'Enter') joinCrew($('join-code-input').value); });
$('copy-invite-btn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(makeInviteUrl()); showToast('Invite link copied.'); }
  catch { showToast(makeInviteUrl()); }
});
$('start-shift-btn').addEventListener('click', () => {
  if (!isHost && !localMode) return;
  sendIntent({ type: 'start' });
});
$('leave-lobby-btn').addEventListener('click', async () => {
  await disconnectRoom();
  showScreen('menu');
});
$('back-to-menu-btn').addEventListener('click', async () => {
  if (!confirm('Leave this shift? Your current shift will end.')) return;
  await disconnectRoom();
  showScreen('menu');
});
$('menu-from-review-btn').addEventListener('click', async () => {
  cashBank = gameState?.cash ?? cashBank;
  localStorage.setItem('ccc-cash', String(cashBank));
  await disconnectRoom();
  showScreen('menu');
});
$('next-shift-btn').addEventListener('click', () => {
  if (!isHost && !localMode) return;
  sendIntent({ type: 'next' });
});
$('chat-form').addEventListener('submit', (event) => {
  event.preventDefault();
  sendChat($('chat-input').value);
  $('chat-input').value = '';
});
$('player-name-input')?.addEventListener('change', currentName);

updatePlayerNameField();
const params = new URLSearchParams(location.search);
if (params.get('room')) {
  $('join-code-input').value = params.get('room');
  joinCrew(params.get('room'));
}
