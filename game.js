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
  return {
    id: randId(), icon: template.icon, type: template.type, title: template.title,
    caller: template.caller, role: template.role, quote: template.quote, clue: template.clue,
    options: shuffled.map((item) => item.text), correct: shuffled.findIndex((item) => item.original === template.correct),
    explain: template.explain, status: 'waiting', claimedBy: null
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
  if (localMode) { handleHostIntent(data, myId); return; }
  if (isHost) { handleHostIntent(data, myId); return; }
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
    if (correct) {
      gameState.solved += 1;
      gameState.cash += 20;
      if (player) player.points += 100;
      gameState.lastResult = { correct: true, title: 'CALLER PROTECTED', explain: call.explain, name: call.caller };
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
  const isMine = call.claimedBy === myId;
  $('work-content').innerHTML = `
    <div class="work-head"><div><span class="call-type">${escapeHTML(call.type)} · INCOMING</span><h2 class="caller-name">${escapeHTML(call.caller)}</h2><div class="caller-detail">${escapeHTML(call.role)}</div></div><span class="urgency">${isMine ? 'YOUR CALL' : `WITH ${escapeHTML(handler.toUpperCase())}`}</span></div>
    <div class="caller-bubble"><div class="caller-quote">“${escapeHTML(call.quote)}”</div></div>
    <div class="clue-strip"><span>✳</span><div><b>CASE NOTE:</b> ${escapeHTML(call.clue)}</div></div>
    <div class="answer-heading"><b>What should ${escapeHTML(call.caller.split(' ')[0])} do?</b><small>CHOOSE ONE RESPONSE</small></div>
    <div class="answer-grid">${call.options.map((option, index) => `<button class="answer-btn" data-choice="${index}" ${canAnswer ? '' : 'disabled'}><span class="answer-key">${String.fromCharCode(65 + index)}</span><span>${escapeHTML(option)}</span></button>`).join('')}</div>
    <div class="call-controls"><span class="claim-note">${canAnswer ? 'YOU ARE HANDLING THIS CALL' : `${escapeHTML(handler)} IS HANDLING THIS CALL · DISCUSS IN CHAT`}</span><span class="claim-note">CASE ${String(gameState.handled + 1).padStart(2, '0')}</span></div>`;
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
