/* ===== 02-state.js: State global: daftar lagu, urutan, volume, player YouTube, rundown acara ===== */
let cuesMap = new Map();
let mainOrder = [];
let bgOrder = [];
let currentCueId = null;
let activeBgId = null;

let isLocked = false;
let isDucked = false;
let masterVolume = 1.0;
let fadeMultiplier = 1.0;
let fadeTimer = null;

let bgMasterVolume = 0.65;
let bgFadeMultiplier = 1.0;
let bgFadeTimer = null;

let searchQuery = '';
let filterMode = 'all';
let isLooping = false;
let isScrubbing = false;

const media = document.getElementById('mainMedia');
const bgMedia = document.getElementById('bgMedia');
const cueListEl = document.getElementById('cueList');
const rundownPanel = document.getElementById('rundownPanel');

let audioCtx = null, gainNode = null, analyser = null, audioInitialized = false, vizBars = [];

let ytPlayer = null;
let ytReady = false;
let ytApiRequested = false;
let ytPollTimer = null;
let ytState = -1;
let pendingYtAutoPlay = false;


let agenda = [], agendaMeta = {}, agendaLog = [];
try { agenda = JSON.parse(localStorage.getItem('stagecue_agenda_v1') || '[]'); agendaMeta = JSON.parse(localStorage.getItem('stagecue_agenda_meta') || '{}'); agendaLog = JSON.parse(localStorage.getItem('stagecue_agenda_log') || '[]'); } catch (_) {}
const saveAgenda = () => { localStorage.setItem('stagecue_agenda_v1', JSON.stringify(agenda)); localStorage.setItem('stagecue_agenda_meta', JSON.stringify(agendaMeta)); localStorage.setItem('stagecue_agenda_log', JSON.stringify(agendaLog)); };

const firedStops = new Set();
let ytStartDone = false;
