'use strict';
/* 额头猜猜猜 独立网页版 — 零依赖 Node 服务（内置 http） */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

/* ---------- 卡包（原样带自 Muse Space e-tou-cai-cai-cai，11 包 × 24 词） ---------- */
const PACKS_RAW = [
['animals','🐼','动物园','毛茸茸和滑溜溜的都在这',[['🐼','熊猫'],['🐱','猫'],['🐶','狗'],['🐰','兔子'],['🦊','狐狸'],['🐻','熊'],['🐵','猴子'],['🐘','大象'],['🦒','长颈鹿'],['🐧','企鹅'],['🦉','猫头鹰'],['🐸','青蛙'],['🐢','乌龟'],['🦈','鲨鱼'],['🐳','鲸鱼'],['🦋','蝴蝶'],['🐝','蜜蜂'],['🕷️','蜘蛛'],['🐴','马'],['🐑','羊'],['🐷','猪'],['🐔','鸡'],['🦆','鸭子'],['🐯','老虎']]],
['food','🍲','美食街','越猜越饿，慎入',[['🍲','火锅'],['🍕','披萨'],['🍣','寿司'],['🍔','汉堡'],['🥟','饺子'],['🍜','面条'],['🎂','蛋糕'],['🍦','冰淇淋'],['🍉','西瓜'],['🍓','草莓'],['🍌','香蕉'],['🍎','苹果'],['🍫','巧克力'],['🧋','奶茶'],['☕','咖啡'],['🍞','面包'],['🥚','鸡蛋'],['🧀','奶酪'],['🌽','玉米'],['🥔','土豆'],['🥕','胡萝卜'],['🌶️','辣椒'],['🍋','柠檬'],['🍇','葡萄']]],
['jobs','🧑‍🚀','职业大集合','长大以后想当什么',[['🩺','医生'],['🧑‍🏫','老师'],['🚒','消防员'],['👮','警察'],['👨‍🍳','厨师'],['🎨','画家'],['🎤','歌手'],['🎬','演员'],['🌾','农民'],['🚕','司机'],['💉','护士'],['💻','程序员'],['🔬','科学家'],['✈️','飞行员'],['🏅','运动员'],['📷','摄影师'],['💈','理发师'],['🏗️','建筑师'],['🎣','渔夫'],['🌻','园丁'],['🎩','魔术师'],['🕵️','侦探'],['🚀','宇航员'],['📦','快递员']]],
['christmas','🎄','圣诞夜','平安夜限定氛围组',[['🎅','圣诞老人'],['🦌','驯鹿'],['⛄','雪人'],['🎄','圣诞树'],['🎁','礼物盒'],['🧦','圣诞袜'],['❄️','雪花'],['🔔','铃铛'],['🍭','拐杖糖'],['🍪','姜饼人'],['🛷','雪橇'],['⭐','星星'],['🕯️','蜡烛'],['🎀','花环'],['🧣','围巾'],['🧤','手套'],['⚪','雪球'],['🔥','壁炉'],['☕','热可可'],['🎩','圣诞帽'],['💡','彩灯'],['🌰','松果'],['🐕','雪橇犬'],['👼','小天使']]],
['daily','🎒','日常小物','家里到处都是的那些',[['📱','手机'],['☂️','雨伞'],['🔑','钥匙'],['👓','眼镜'],['🧢','帽子'],['👟','鞋子'],['🎒','书包'],['🪥','牙刷'],['🪞','镜子'],['🪑','椅子'],['🛋️','沙发'],['💡','台灯'],['⏰','闹钟'],['✂️','剪刀'],['☕','杯子'],['🥄','勺子'],['🧖','毛巾'],['🧼','肥皂'],['🛏️','枕头'],['🛌','被子'],['🚲','自行车'],['📷','相机'],['🎸','吉他'],['🎹','钢琴']]],
['fantasy','🐉','魔法世界','童话和冒险的主角们',[['🧙','巫师'],['🧙‍♀️','女巫'],['🐉','龙'],['🦄','独角兽'],['🧝','精灵'],['🧜','人鱼'],['⚔️','骑士'],['👸','公主'],['🤴','王子'],['🏴‍☠️','海盗'],['🧛','吸血鬼'],['🐺','狼人'],['👻','幽灵'],['🤖','机器人'],['👽','外星人'],['🦸','超级英雄'],['🥷','忍者'],['🗡️','武士'],['🪄','魔法棒'],['🧰','宝箱'],['🗺️','藏宝图'],['🏰','城堡'],['🧞','灯神'],['🧚','仙子']]],
['anime','📺','动漫角色','二次元主角大集合',[['🕶️','五条悟'],['👁️','佐助'],['🍥','鸣人'],['👒','路飞'],['🔍','柯南'],['🔔','哆啦A梦'],['🏀','樱木花道'],['🌊','炭治郎'],['🎋','祢豆子'],['🕊️','艾伦'],['⚔️','利威尔'],['🗡️','索隆'],['🍳','山治'],['🍊','娜美'],['🐒','悟空'],['👑','贝吉塔'],['⚡','皮卡丘'],['🧢','小智'],['🌙','美少女战士'],['🐶','犬夜叉'],['❄️','杀生丸'],['🍰','L'],['📓','夜神月'],['📖','卡卡西']]],
['games','🎮','游戏角色','Load 也在里面哦',[['🎓','Load'],['✨','派蒙'],['⚔️','李白'],['🌪️','亚索'],['🗡️','林克'],['🍄','马里奥'],['⛏️','史蒂夫'],['💥','苦力怕'],['📦','空投'],['🎭','杰克'],['📸','三月七'],['🐰','阿米娅'],['⛩️','晴明'],['🔥','喷火龙'],['🦔','索尼克'],['🌻','向日葵'],['🐦','愤怒的小鸟'],['🧱','俄罗斯方块'],['🥋','春丽'],['🥷','源氏'],['❄️','巫妖王'],['🐶','西施惠'],['🪖','士官长'],['🫘','糖豆人']]],
['landmarks','🗺️','城市地标','环游世界不用机票',[['🦆','北京'],['🌃','上海'],['🌺','广州'],['🏙️','深圳'],['🐼','成都'],['🏮','西安'],['🍵','杭州'],['🌸','南京'],['🌶️','重庆'],['🍜','武汉'],['🧱','长城'],['🏯','故宫'],['🔮','东方明珠'],['🪷','西湖'],['🗿','兵马俑'],['🥐','埃菲尔铁塔'],['🗽','自由女神'],['🌉','伦敦塔桥'],['🗼','东京塔'],['🗻','富士山'],['🐚','悉尼歌剧院'],['🔺','金字塔'],['🕌','泰姬陵'],['🌅','圣托里尼']]],
['cnfood','🍜','中国美食','从螺蛳粉到北京烤鸭',[['🍜','螺蛳粉'],['🧈','臭豆腐'],['🧋','珍珠奶茶'],['🍲','火锅'],['🍢','烤串'],['🥘','麻辣烫'],['🥟','饺子'],['⚪','汤圆'],['🍙','粽子'],['🥮','月饼'],['🍡','糖葫芦'],['🥞','煎饼果子'],['🥣','兰州拉面'],['🦆','北京烤鸭'],['🍛','麻婆豆腐'],['🧺','小笼包'],['🥙','肉夹馍'],['🥗','凉皮'],['🌶️','酸辣粉'],['🍝','热干面'],['🍥','肠粉'],['🌸','烧麦'],['🥖','油条'],['🥛','豆浆']]],
['classics','📺','经典角色','妈妈和妹妹都熟的那种',[['👑','甄嬛'],['🐒','孙悟空'],['🪷','哪吒'],['🎃','葫芦娃'],['🐑','喜羊羊'],['🐻','熊大'],['🪓','光头强'],['📿','唐僧'],['🐷','猪八戒'],['🐍','白娘子'],['🪭','济公'],['🌙','包青天'],['🌸','林黛玉'],['🪶','诸葛亮'],['🐯','武松'],['🌳','鲁智深'],['🔥','红孩儿'],['🐂','牛魔王'],['👁️','二郎神'],['🐇','嫦娥'],['🐺','灰太狼'],['💤','懒羊羊'],['🍯','熊二'],['🐦','还珠格格']]],
];
const PACKS = PACKS_RAW.map(([id,emoji,name,desc,cards])=>({id,emoji,name,desc,cards:cards.map(([e,w])=>({emoji:e,word:w}))}));

/* ---------- 状态与持久化 ---------- */
let DB = { rooms: {} };
try { if (fs.existsSync(DATA_FILE)) DB = JSON.parse(fs.readFileSync(DATA_FILE,'utf8')); } catch(e){ console.error('load data failed', e.message); }
let saveTimer = null;
function save(){ clearTimeout(saveTimer); saveTimer = setTimeout(()=>{ try{ fs.writeFileSync(DATA_FILE, JSON.stringify(DB)); }catch(e){ console.error('save failed', e.message); } }, 200); }

const uid = ()=>crypto.randomBytes(8).toString('hex');
const newToken = ()=>crypto.randomBytes(24).toString('hex');
const hash = t=>crypto.createHash('sha256').update(String(t)).digest('hex');
const shuffle = a=>{ a=[...a]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const cleanNick = n=>String(n||'').trim().slice(0,16);
function err(msg){ const e=new Error(msg); e.expose=true; return e; }

function getRoom(code){ const r=DB.rooms[String(code||'')]; if(!r) throw err('找不到这个房间'); return r; }
function authPlayer(room, token){
  if(!token) throw err('缺少 token');
  const h=hash(token);
  const p=room.players.find(p=>p.tokenHash===h);
  if(!p) throw err('token 无效或座位不存在');
  return p;
}
function addMessage(room, type, text, player){
  room.lastMessageId=(room.lastMessageId||0)+1;
  const m={id:room.lastMessageId,type,text,playerId:player?player.id:null,nickname:player?player.nickname:null,createdAt:Date.now()};
  room.messages.push(m); if(room.messages.length>300) room.messages=room.messages.slice(-300);
  return m;
}
function newPlayer(nickname){
  const token=newToken();
  return { player:{ id:uid(), nickname, tokenHash:hash(token), score:0, ready:false, card:null, swell:0,
    eliminated:false, guessedCorrect:false, excluded:[], wakeEnabled:false, webhookUrl:null, webhookToken:null }, token };
}
function packById(id){ return PACKS.find(p=>p.id===id)||PACKS[0]; }
function candidateWords(room){
  if(room.useCustom){
    const custom=room.customWords.map(c=>c.word);
    if(custom.length>=12) return shuffle(custom).slice(0,24);
    const fill=shuffle(packById(room.packId).cards.map(c=>c.word).filter(w=>!custom.includes(w))).slice(0,12-custom.length);
    return shuffle([...custom,...fill]);
  }
  return packById(room.packId).cards.map(c=>c.word);
}
function previewWords(room){ /* 大厅预览必须稳定，轮询不能每次洗牌导致页面自己刷新 */
  if(room.useCustom){
    const custom=room.customWords.map(c=>c.word);
    if(custom.length>=12) return custom.slice(0,24);
    const fill=packById(room.packId).cards.map(c=>c.word).filter(w=>!custom.includes(w)).slice(0,12-custom.length);
    return [...custom,...fill];
  }
  return packById(room.packId).cards.map(c=>c.word);
}

/* ---------- 唤醒桥 ---------- */
function wakePayload(room, ev){
  const cur=room.players.find(p=>p.id===room.currentPlayerId);
  const payload={ roomCode:room.code, eventType:ev.type, dedupeKey:ev.dedupeKey, needAction:ev.needAction,
    round:room.round, currentPlayer:cur?cur.nickname:null,
    pendingQuestionId:room.turnQuestion?room.turnQuestion.id:null,
    latestMessageId:room.lastMessageId||0 };
  if(ev.type==='answer_question'){ payload.askerNickname=ev.askerNickname||null; payload.questionText=ev.questionText||null; }
  return payload;
}
async function dispatchWake(room, ev){
  const target=room.players.find(p=>p.id===ev.targetPlayerId);
  if(!target || !target.webhookUrl) return;
  ev.webhookAttemptedAt=Date.now();
  try{
    const headers={'Content-Type':'application/json'};
    if(target.webhookToken) headers['x-etou-token']=target.webhookToken;
    const ctrl=new AbortController(); const t=setTimeout(()=>ctrl.abort(),10000);
    const res=await fetch(target.webhookUrl,{method:'POST',headers,body:JSON.stringify(wakePayload(room,ev)),signal:ctrl.signal});
    clearTimeout(t);
    ev.webhookHttpStatus=res.status;
    if(res.status>=200&&res.status<300){ ev.webhookStatus='delivered'; ev.webhookError=null; ev.acked=true; }
    else { ev.webhookStatus='failed'; ev.webhookError='HTTP '+res.status; }
  }catch(e){ ev.webhookStatus='failed'; ev.webhookHttpStatus=null; ev.webhookError=(e.name==='AbortError'?'timeout after 10000ms':(e.message||String(e))).slice(0,200); }
  save();
}
function emitWake(room, type, target, needAction, extra={}){
  if(!target || !target.wakeEnabled) return null;
  const dedupeKey=[room.code,room.round,room.currentPlayerId||'-',room.turnQuestion?room.turnQuestion.id:'-',room.lastMessageId||0,type,target.id].join(':');
  if(room.wakeEvents.some(e=>e.dedupeKey===dedupeKey)) return null;
  const ev={ id:uid(), type, roomCode:room.code, round:room.round, targetPlayerId:target.id, targetNickname:target.nickname,
    currentPlayerId:room.currentPlayerId, pendingQuestionId:room.turnQuestion?room.turnQuestion.id:null,
    latestMessageId:room.lastMessageId||0, needAction, dedupeKey, createdAt:Date.now(), acked:false,
    webhookStatus:null, webhookHttpStatus:null, webhookAttemptedAt:null, webhookError:null, ...extra };
  room.wakeEvents.push(ev); if(room.wakeEvents.length>500) room.wakeEvents=room.wakeEvents.slice(-500);
  save(); dispatchWake(room,ev);
  return ev;
}
function wakeStillRelevant(room, ev){
  if(ev.acked) return false;
  const target=room.players.find(p=>p.id===ev.targetPlayerId);
  if(!target || !target.wakeEnabled) return false;
  if(ev.type==='your_turn') return room.status==='playing' && room.currentPlayerId===ev.targetPlayerId;
  if(ev.type==='answer_question') return room.status==='playing' && !!room.turnQuestion && room.turnQuestion.id===ev.pendingQuestionId && !(ev.targetPlayerId in room.turnQuestion.answers);
  if(ev.type==='answers_complete') return room.status==='playing' && room.currentPlayerId===ev.targetPlayerId && !!room.turnQuestion && room.turnQuestion.id===ev.pendingQuestionId;
  return true; // round_end / game_end
}
function publicWake(room, ev){
  return { id:ev.id, type:ev.type, eventType:ev.type, roomCode:ev.roomCode, round:ev.round,
    targetPlayerId:ev.targetPlayerId, targetNickname:ev.targetNickname, currentPlayerId:ev.currentPlayerId,
    pendingQuestionId:ev.pendingQuestionId, latestMessageId:ev.latestMessageId, needAction:ev.needAction,
    dedupeKey:ev.dedupeKey, createdAt:ev.createdAt, askerNickname:ev.askerNickname||null, questionText:ev.questionText||null,
    webhookStatus:ev.webhookStatus, webhookHttpStatus:ev.webhookHttpStatus, webhookAttemptedAt:ev.webhookAttemptedAt, webhookError:ev.webhookError };
}

/* ---------- 游戏逻辑 ---------- */
function activePlayers(room){ return room.players.filter(p=>!p.eliminated && !p.guessedCorrect); }
function checkRoundEnd(room){
  if(room.status!=='playing') return false;
  if(activePlayers(room).length===0){
    room.status='roundEnd'; room.currentPlayerId=null; room.turnQuestion=null;
    addMessage(room,'system',`第 ${room.round} 轮结束！大家的卡都揭晓啦`);
    room.players.forEach(p=>emitWake(room,'round_end',p,'本轮结束，看结果或等房主开下一轮'));
    save(); return true;
  }
  return false;
}
function advanceTurn(room){
  if(checkRoundEnd(room)) return;
  const idx=room.players.findIndex(p=>p.id===room.currentPlayerId);
  for(let i=1;i<=room.players.length;i++){
    const p=room.players[(idx+i)%room.players.length];
    if(!p.eliminated && !p.guessedCorrect){
      room.currentPlayerId=p.id; room.turnQuestion=null;
      emitWake(room,'your_turn',p,'轮到你提问或猜词');
      save(); return;
    }
  }
}
function publicState(room, me, light=false, sinceMessageId=0){
  const revealAll = room.status==='roundEnd' || room.status==='finished';
  const players=room.players.map(p=>({
    id:p.id, nickname:p.nickname, score:p.score, ready:p.ready, isHost:p.id===room.hostId,
    swell:p.swell, eliminated:p.eliminated, guessedCorrect:p.guessedCorrect,
    card:(revealAll || p.eliminated || p.guessedCorrect || (me && p.id!==me.id)) ? p.card : null,
    isCurrent:room.currentPlayerId===p.id,
  }));
  const messages=room.messages.filter(m=>m.id>sinceMessageId).slice(light?-30:-100);
  const state={ code:room.code, status:room.status, round:room.round, packId:room.packId, useCustom:room.useCustom,
    hostId:room.hostId, currentPlayerId:room.currentPlayerId, players, messages,
    lastMessageId:room.lastMessageId||0,
    turnQuestion:room.turnQuestion?{id:room.turnQuestion.id,askerId:room.turnQuestion.askerId,
      askerNickname:(room.players.find(p=>p.id===room.turnQuestion.askerId)||{}).nickname||null,
      text:room.turnQuestion.text, answers:room.turnQuestion.answers}:null,
    candidates:{ words: room.status==='lobby'||room.status==='roundEnd' ? previewWords(room) : room.candidates },
    customWords:room.customWords, customCount:room.customWords.length,
    me: me?{ id:me.id, nickname:me.nickname, isHost:me.id===room.hostId, excluded:me.excluded,
      wakeEnabled:me.wakeEnabled, hasWakeWebhook:!!me.webhookUrl, hasWakeWebhookToken:!!me.webhookToken }:null,
  };
  if(!light) state.packs=PACKS;
  return state;
}

const joinFails=new Map(); // ip -> {count, until}
function checkJoinRate(ip){
  const rec=joinFails.get(ip);
  if(rec && rec.until>Date.now()) throw err('加入尝试太频繁，请稍后再试');
}
function noteJoinFail(ip){
  const rec=joinFails.get(ip)||{count:0,until:0,windowStart:Date.now()};
  if(Date.now()-rec.windowStart>60000){ rec.count=0; rec.windowStart=Date.now(); }
  rec.count++; if(rec.count>=10) rec.until=Date.now()+60000;
  joinFails.set(ip,rec);
}

const ACTIONS={
  listpacks(){ return { packs:PACKS }; },
  createroom(a){
    const nickname=cleanNick(a.nickname); if(!nickname) throw err('请输入昵称');
    let code; do{ code=String(Math.floor(1000+Math.random()*9000)); }while(DB.rooms[code]);
    const {player,token}=newPlayer(nickname); player.ready=true;
    const room={ code, status:'lobby', round:0, packId:packById(a.packId).id, useCustom:false,
      hostId:player.id, currentPlayerId:null, turnQuestion:null, players:[player], messages:[],
      lastMessageId:0, questionSeq:0, candidates:[], customWords:[], wakeEvents:[], createdAt:Date.now() };
    DB.rooms[code]=room; addMessage(room,'system',`${nickname} 创建了房间`,player); save();
    return { code, playerId:player.id, token, state:publicState(room,player) };
  },
  joinroom(a,ctx){
    checkJoinRate(ctx.ip);
    const nickname=cleanNick(a.nickname); if(!nickname) throw err('请输入昵称');
    let room; try{ room=getRoom(a.code); }catch(e){ noteJoinFail(ctx.ip); throw e; }
    if(room.status==='finished'){ noteJoinFail(ctx.ip); throw err('这场游戏已经结束啦'); }
    const existing=room.players.find(p=>p.nickname===nickname);
    if(existing){ // 同昵称找回座位，轮换 token
      const token=newToken(); existing.tokenHash=hash(token); save();
      return { code:room.code, playerId:existing.id, token, reclaimed:true, state:publicState(room,existing) };
    }
    if(room.players.length>=8) throw err('房间满了（最多 8 人）');
    const {player,token}=newPlayer(nickname);
    room.players.push(player); addMessage(room,'system',`${nickname} 加入了房间`,player); save();
    return { code:room.code, playerId:player.id, token, state:publicState(room,player) };
  },
  getstate(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token); return { state:publicState(room,me) }; },
  getgamestate(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    return { state:publicState(room,me,true,Number(a.sinceMessageId)||0) }; },
  setready(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    me.ready=a.ready!==undefined?!!a.ready:!me.ready; save(); return { state:publicState(room,me,true) }; },
  setpack(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(me.id!==room.hostId) throw err('只有房主能换卡包');
    if(room.status==='playing') throw err('游戏中不能换卡包');
    room.packId=packById(a.packId).id; room.useCustom=false; save(); return { state:publicState(room,me,true) }; },
  setusecustom(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(me.id!==room.hostId) throw err('只有房主能选词库');
    if(room.status==='playing') throw err('游戏中不能换词库');
    room.useCustom=!!a.useCustom; save(); return { state:publicState(room,me,true) }; },
  addcustomwords(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    const words=String(a.words||a.word||'').split(/[\s,，、;；]+/).map(w=>w.trim()).filter(Boolean);
    let added=0, skipped=0;
    for(const w of words){ const word=w.slice(0,20);
      if(room.customWords.some(c=>c.word===word)){ skipped++; continue; }
      room.customWords.push({word,addedBy:me.nickname,addedById:me.id}); added++; }
    save(); return { added, skipped, state:publicState(room,me,true) }; },
  deletecustomword(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    const i=room.customWords.findIndex(c=>c.word===a.word); if(i<0) throw err('没有这个词');
    if(room.customWords[i].addedById!==me.id && me.id!==room.hostId) throw err('只能删自己加的词');
    room.customWords.splice(i,1); save(); return { state:publicState(room,me,true) }; },
  startround(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(me.id!==room.hostId) throw err('只有房主能开局');
    if(room.players.length<2) throw err('至少需要 2 个人');
    if(room.status==='playing') throw err('已经在游戏中啦');
    room.round++; room.status='playing'; room.turnQuestion=null;
    room.candidates=candidateWords(room);
    const deck=shuffle(room.candidates);
    room.players.forEach((p,i)=>{ p.card=deck[i%deck.length]; p.swell=0; p.eliminated=false; p.guessedCorrect=false; p.excluded=[]; p.ready=false; });
    room.currentPlayerId=room.players[0].id;
    addMessage(room,'system',`第 ${room.round} 轮开始！${room.players[0].nickname} 先提问`);
    emitWake(room,'your_turn',room.players[0],'轮到你提问或猜词');
    save(); return { state:publicState(room,me,true) }; },
  askquestion(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(room.status!=='playing') throw err('还没开局');
    if(room.currentPlayerId!==me.id) throw err('还没轮到你');
    if(room.turnQuestion) throw err('这一回合已经问过了');
    const text=String(a.text||a.question||'').trim().slice(0,100); if(!text) throw err('请输入问题');
    room.questionSeq++;
    room.turnQuestion={id:room.questionSeq,askerId:me.id,text,answers:{}};
    addMessage(room,'question',`${me.nickname} 问：${text}`,me);
    room.players.filter(p=>p.id!==me.id && !p.eliminated).forEach(p=>
      emitWake(room,'answer_question',p,'等你回答是/不是/不好说',{askerNickname:me.nickname,questionText:text}));
    save(); return { state:publicState(room,me,true) }; },
  answerquestion(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(!room.turnQuestion) throw err('现在没有待回答的问题');
    if(room.turnQuestion.askerId===me.id) throw err('不能回答自己的问题');
    const ans=['yes','no','maybe'].includes(a.answer)?a.answer:null; if(!ans) throw err('回答只能是 yes/no/maybe');
    room.turnQuestion.answers[me.id]=ans;
    const label={yes:'是',no:'不是',maybe:'不好说'}[ans];
    addMessage(room,'answer',`${me.nickname} 回答：${label}`,me);
    const others=room.players.filter(p=>p.id!==room.turnQuestion.askerId && !p.eliminated);
    if(others.every(p=>p.id in room.turnQuestion.answers)){
      const asker=room.players.find(p=>p.id===room.turnQuestion.askerId);
      emitWake(room,'answers_complete',asker,'大家答完了，该你猜词或结束回合');
    }
    save(); return { state:publicState(room,me,true) }; },
  makeguess(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(room.status!=='playing') throw err('还没开局');
    if(room.currentPlayerId!==me.id) throw err('还没轮到你');
    const word=String(a.word||'').trim(); if(!word) throw err('请选择要猜的词');
    let result;
    if(word===me.card){
      const pts=me.swell===0?3:(me.swell===1?2:1);
      me.score+=pts; me.guessedCorrect=true; result={correct:true,points:pts};
      addMessage(room,'system',`🎉 ${me.nickname} 猜对了「${word}」，+${pts} 分！`,me);
    }else{
      me.swell++; result={correct:false,swell:me.swell};
      if(me.swell>=3){ me.eliminated=true;
        addMessage(room,'system',`💥 ${me.nickname} 猜了「${word}」，膨胀满 3 次爆棉出局！卡是「${me.card}」`,me);
      }else addMessage(room,'system',`🎈 ${me.nickname} 猜了「${word}」，不对，膨胀 ${me.swell}/3`,me);
    }
    room.turnQuestion=null;
    if(!checkRoundEnd(room)) advanceTurn(room);
    save(); return { ...result, state:publicState(room,me,true) }; },
  endturn(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(room.status!=='playing') throw err('还没开局');
    if(room.currentPlayerId!==me.id && me.id!==room.hostId) throw err('只有当前玩家或房主能结束回合');
    addMessage(room,'system',`⏭️ ${me.nickname} 结束回合`,me);
    room.turnQuestion=null; advanceTurn(room); save();
    return { state:publicState(room,me,true) }; },
  sendchat(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    const text=String(a.text||'').trim().slice(0,200); if(!text) throw err('请输入内容');
    addMessage(room,'chat',text,me); save(); return { state:publicState(room,me,true) }; },
  toggleexclude(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    const word=String(a.word||'');
    const i=me.excluded.indexOf(word);
    if(i>=0) me.excluded.splice(i,1); else me.excluded.push(word);
    save(); return { excluded:me.excluded, state:publicState(room,me,true) }; },
  clearexcluded(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    me.excluded=[]; save(); return { state:publicState(room,me,true) }; },
  endround(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(me.id!==room.hostId) throw err('只有房主能结束本轮');
    room.status='roundEnd'; room.currentPlayerId=null; room.turnQuestion=null;
    addMessage(room,'system',`房主结束了第 ${room.round} 轮，揭晓所有卡`);
    room.players.forEach(p=>emitWake(room,'round_end',p,'本轮结束，看结果或等房主开下一轮'));
    save(); return { state:publicState(room,me,true) }; },
  finishgame(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(me.id!==room.hostId) throw err('只有房主能结束整场');
    room.status='finished'; room.currentPlayerId=null; room.turnQuestion=null;
    const rank=[...room.players].sort((x,y)=>y.score-x.score).map(p=>`${p.nickname} ${p.score}分`).join('，');
    addMessage(room,'system',`🏆 整场结束！排名：${rank}`);
    room.players.forEach(p=>emitWake(room,'game_end',p,'整场结束，看最终排名'));
    save(); return { state:publicState(room,me,true) }; },
  resetscores(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    if(me.id!==room.hostId) throw err('只有房主能清零分数');
    room.players.forEach(p=>{p.score=0;p.card=null;p.swell=0;p.eliminated=false;p.guessedCorrect=false;p.ready=false;});
    room.status='lobby'; room.round=0; room.currentPlayerId=null; room.turnQuestion=null;
    save(); return { state:publicState(room,me,true) }; },
  leaveroom(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    const wasCurrent=room.currentPlayerId===me.id;
    room.players=room.players.filter(p=>p.id!==me.id);
    addMessage(room,'system',`${me.nickname} 离开了房间`);
    if(room.players.length===0){ delete DB.rooms[room.code]; save(); return { left:true }; }
    if(room.hostId===me.id) room.hostId=room.players[0].id;
    if(wasCurrent && room.status==='playing'){ room.turnQuestion=null; room.currentPlayerId=room.players[0].id; advanceTurn(room); }
    checkRoundEnd(room); save(); return { left:true }; },
  setwakeenabled(a){ const room=getRoom(a.code); const me=authPlayer(room,a.token);
    me.wakeEnabled=!!a.enabled;
    if(a.webhookUrl!==undefined) me.webhookUrl=a.webhookUrl?String(a.webhookUrl).slice(0,500):null;
    if(a.webhookToken!==undefined) me.webhookToken=a.webhookToken?String(a.webhookToken).slice(0,500):null;
    save();
    return { wakeEnabled:me.wakeEnabled, hasWakeWebhook:!!me.webhookUrl, hasWakeWebhookToken:!!me.webhookToken,
      state:publicState(room,me,true) }; },
  listpendingwakes(a){ const room=getRoom(a.code);
    return { events:room.wakeEvents.filter(ev=>wakeStillRelevant(room,ev)).map(ev=>publicWake(room,ev)) }; },
  ackwake(a){ const room=getRoom(a.code);
    const ev=room.wakeEvents.find(e=>e.id===a.eventId); if(ev){ ev.acked=true; save(); }
    return { acked:true }; },
  async dispatchpendingwakes(a){ const room=getRoom(a.code);
    const pending=room.wakeEvents.filter(ev=>wakeStillRelevant(room,ev));
    for(const ev of pending) await dispatchWake(room,ev);
    return { events:pending.map(ev=>publicWake(room,ev)) }; },
};

/* ---------- 前端页面（内嵌） ---------- */
const PAGE = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>额头猜猜猜</title>
<style>
body{font-family:ui-rounded,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif;margin:0;background-color:#fff8ec;background-image:radial-gradient(#f0dfc4 1.6px,transparent 1.6px);background-size:22px 22px;color:#263238}
.wrap{max-width:760px;margin:0 auto;padding:16px}
h1{text-align:center;font-size:34px;font-weight:900;letter-spacing:2px;text-shadow:2px 2px 0 #ffc93c}
.card{background:#fff;border:2px solid #f0dfc4;border-radius:20px;padding:14px;margin:12px 0;box-shadow:0 3px 0 #f0dfc4}
button{background:#ff5a5f;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-size:15px;font-weight:800;cursor:pointer;margin:3px;box-shadow:0 3px 0 #d63a3f}
button:active{transform:translateY(2px);box-shadow:none}
button.ghost{background:#fff;color:#ff5a5f;border:2px solid #ffb3b5;box-shadow:0 3px 0 #ffd9da} button:disabled{opacity:.45}
input,select,textarea{padding:10px;border:2px solid #f0dfc4;border-radius:14px;font-size:16px;margin:3px;max-width:100%;background:#fffdf7}
.players{display:flex;flex-wrap:wrap;gap:10px}.player{position:relative;border:3px solid transparent;border-radius:24px;padding:14px 10px 10px;min-width:118px;flex:1;text-align:center;color:#263238}
.player.cur{border-color:#ff5a5f;box-shadow:0 0 0 3px #ffc93c}
.player .turn{position:absolute;top:-12px;left:12px;background:#ff5a5f;color:#fff;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:900}
.forehead{display:inline-block;transform:rotate(-2deg);background:#fff;border:2px solid #263238;border-radius:12px;box-shadow:2px 2px 0 #263238;padding:6px 12px;font-size:19px;font-weight:900;margin:4px 0 8px}
.forehead .big{font-size:30px;vertical-align:-4px}
.player.cur .forehead{animation:wiggle .6s ease-in-out infinite}
@keyframes wiggle{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(1deg)}}
.pname{font-weight:900;font-size:16px}.pscore{font-size:13px;font-weight:700;color:rgba(38,50,56,.7)}
.board{display:flex;flex-wrap:wrap;gap:7px}.word{border:2px solid #f0dfc4;background:#fffdf7;border-radius:16px;padding:7px 10px;cursor:pointer;font-weight:700;text-align:center}
.word .big{display:block;font-size:24px;line-height:1.15}
.word.out{text-decoration:line-through;opacity:.35}.word.seen{background:#ffe3e3;border-color:#ffb3b5}
.msg{padding:4px 0;border-bottom:1px dashed #f0dfc4}.small{font-size:13px;color:#7a6a58}
</style></head><body><div class="wrap">
<h1>🎈 额头猜猜猜</h1><div id="app">加载中…</div></div>
<script>
let S=null, packs=[], selPack='animals', timer=null;
const PCOLORS=['#ffe3e3','#d3f9f3','#fff3bf','#e5dbff','#d3f9d8','#ffd8a8','#c5f6fa','#f3d9fa'];
function emojiOf(word){ for(const p of packs){ const c=p.cards.find(c=>c.word===word); if(c) return c.emoji; } return '🎴'; }
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function saved(){ try{return JSON.parse(localStorage.getItem('etou')||'null')}catch(e){return null} }
function saveLocal(v){ v?localStorage.setItem('etou',JSON.stringify(v)):localStorage.removeItem('etou') }
async function api(action,args={}){
  const r=await fetch('api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,args})});
  const j=await r.json(); if(!j.ok) throw new Error(j.error||'出错了'); return j.data;
}
async function act(action,extra={}){
  const sv=saved(); if(!sv) return;
  try{ const d=await api(action,{code:sv.code,token:sv.token,...extra}); if(d.state){S=d.state;render()} return d; }
  catch(e){ alert(e.message); }
}
async function poll(){ const sv=saved(); if(!sv) return;
  try{ const d=await api('getgamestate',{code:sv.code,token:sv.token}); S=d.state; render(); }
  catch(e){ /* 网络抖动/部署重启不丢座位，下次轮询重试；token 真失效则同昵称找回 */ 
    try{ const d=await api('joinroom',{code:sv.code,nickname:sv.nickname});
      saveLocal({code:d.code,nickname:sv.nickname,token:d.token}); S=d.state; render(); }
    catch(e2){ /* 保留本地记录，首页自动预填昵称和房间码 */ if(!S) render(); } }
}
function startPoll(){ clearInterval(timer); timer=setInterval(poll,2000); }
async function createRoom(){ const nickname=$('nick').value.trim(); if(!nickname) return alert('请输入昵称');
  const d=await api('createroom',{nickname,packId:selPack}); saveLocal({code:d.code,nickname,token:d.token}); S=d.state; render(); startPoll(); }
async function joinRoom(){ const nickname=$('nick').value.trim(), code=$('code').value.trim();
  if(!nickname||!code) return alert('请输入昵称和房间码');
  try{ const d=await api('joinroom',{nickname,code}); saveLocal({code:d.code,nickname,token:d.token}); S=d.state; render(); startPoll(); }
  catch(e){ alert(e.message) } }
async function leave(){ await act('leaveroom'); saveLocal(null); S=null; clearInterval(timer); render(); }
function packPreview(){ const p=packs.find(x=>x.id===selPack); if(!p) return '';
  return '<div class="board">'+p.cards.map(c=>'<span class="word"><span class="big">'+c.emoji+'</span>'+esc(c.word)+'</span>').join('')+'</div>'; }
function renderHome(){
  const sv=saved();
  $('app').innerHTML='<div class="card"><p>昵称 <input id="nick" value="'+esc(sv?sv.nickname:'')+'" placeholder="你的名字"></p>'
  +'<p>卡包 <select id="pack" onchange="selPack=this.value;render()">'+packs.map(p=>'<option value="'+p.id+'"'+(p.id===selPack?' selected':'')+'>'+p.emoji+' '+esc(p.name)+'</option>').join('')+'</select></p>'
  +packPreview()
  +'<p><button onclick="createRoom()">创建房间</button></p>'
  +'<p>房间码 <input id="code" inputmode="numeric" maxlength="4" value="'+esc(new URLSearchParams(location.search).get('room')||(sv?sv.code:''))+'" placeholder="4 位码"> <button class="ghost" onclick="joinRoom()">加入房间</button></p></div>';
}
const KEEP=['chat','q','custom','wakeUrl','wakeToken','nick','code','guess','pack','pack2'];
let lastRenderKey='', customOpen=false;
function stateKey(){ return S?JSON.stringify([S.status,S.round,S.currentPlayerId,S.turnQuestion,S.players,S.messages,S.candidates,S.customWords,S.packId,S.useCustom,S.me]):'home'+selPack; }
function keepInputs(){ const v={}; let focus=null;
  for(const id of KEEP){ const el=$(id); if(el&&el.value) v[id]=el.value; }
  const a=document.activeElement;
  if(a&&KEEP.includes(a.id)) focus={id:a.id,start:a.selectionStart,end:a.selectionEnd};
  return {v,focus}; }
function restoreInputs(k){ for(const id in k.v){ const el=$(id); if(el) el.value=k.v[id]; }
  if(k.focus){ const el=$(k.focus.id); if(el){ el.focus();
    try{ el.setSelectionRange(k.focus.start,k.focus.end); }catch(e){} } } }
let lastUrgentKey='';
function render(force){
  const key=stateKey();
  if(!force&&key===lastRenderKey) return; /* 状态没变不重绘，下拉/输入不被打断 */
  const urgent=S?JSON.stringify([S.status,S.currentPlayerId,S.turnQuestion]):'';
  const typing=document.activeElement&&['custom','chat','q'].includes(document.activeElement.id);
  if(!force&&typing&&urgent===lastUrgentKey) return; /* 输入时非紧急变化不重绘，展开和内容不被冲掉 */
  lastUrgentKey=urgent;
  lastRenderKey=key;
  const keep=keepInputs();
  if(!S){ renderHome(); restoreInputs(keep); return; }
  const me=S.me, isHost=me&&me.isHost, myTurn=S.currentPlayerId===(me&&me.id);
  let h='<div class="card"><b>房间 '+esc(S.code)+'</b> · 第 '+S.round+' 轮 · '+esc(S.status)
    +' <button class="ghost" onclick="invite()">📋 复制邀请链接拉朋友</button>'
    +' <button class="ghost" onclick="leave()">离开房间</button></div>';
  h+='<div class="card"><div class="players">'+S.players.map((p,i)=>
    '<div class="player'+(p.isCurrent?' cur':'')+'" style="background:'+PCOLORS[i%PCOLORS.length]+'">'
    +(p.isCurrent?'<span class="turn">'+(me&&p.id===me.id?'轮到你啦！':'提问中…')+'</span>':'')
    +'<div class="forehead">'+(p.card?'<span class="big">'+emojiOf(p.card)+'</span> '+esc(p.card):'<span style="color:#b388ff">❓ ❓ ❓</span>')+'</div>'
    +'<div class="pname">'+esc(p.nickname)+(p.isHost?' 👑':'')+(me&&p.id===me.id?'（你）':'')+'</div>'
    +'<div class="pscore">'+p.score+' 分'+(p.swell?' · '+'🎈'.repeat(p.swell):'')
    +(p.guessedCorrect?' · 🎯 猜对啦':p.eliminated?' · 💥 爆成棉花':p.ready?' · ✅ 已准备':'')
    +(me&&p.id===me.id&&!p.card&&S.status==='playing'?'<br>你的卡，你看不见 🤫':'')
    +'</div></div>').join('')+'</div></div>';
  if(S.status==='lobby'||S.status==='roundEnd'){
    h+='<div class="card"><p>卡包 <select id="pack2" '+(isHost?'':'disabled')+' onchange="act(\\'setpack\\',{packId:this.value})">'
      +packs.map(p=>'<option value="'+p.id+'"'+(p.id===S.packId?' selected':'')+'>'+p.emoji+' '+esc(p.name)+'</option>').join('')+'</select>'
      +' <label><input type="checkbox" '+(S.useCustom?'checked':'')+' '+(isHost?'':'disabled')+' onchange="act(\\'setusecustom\\',{useCustom:this.checked})"> 用自定义词库</label></p>'
      +'<div class="board">'+S.candidates.words.map(w=>'<span class="word"><span class="big">'+emojiOf(w)+'</span>'+esc(w)+'</span>').join('')+'</div>'
      +'<p><button class="ghost" onclick="act(\\'setready\\',{})">准备 / 取消准备</button>'
      +(isHost?' <button onclick="act(\\'startround\\',{})">'+(S.status==='roundEnd'?'再来一轮':'开始游戏')+'</button>':' 等房主开局…')+'</p></div>';
  }
  h+='<div class="card"><details '+(customOpen?'open':'')+' ontoggle="customOpen=this.open"><summary><b>✏️ 自定义词库</b> <span class="small">已加 '+S.customCount+' 个，点开加词</span></summary>'
    +'<p class="small">12 个纯自定义，不足从卡包补齐；房主勾选「用自定义词库」后下一轮生效</p>'
    +'<div class="board">'+S.customWords.map(c=>'<span class="word">'+esc(c.word)+' <span class="small">('+esc(c.addedBy)+')</span> <a href="#" onclick="act(\\'deletecustomword\\',{word:\\''+esc(c.word)+'\\'});return false">✕</a></span>').join('')+'</div>'
    +'<p><textarea id="custom" rows="2" cols="36" placeholder="粘贴词，空格/逗号/换行分隔"></textarea><button onclick="addCustom()">加词</button></p></details></div>';
  if(S.status==='playing'){
    const seen=new Set(S.players.filter(p=>me&&p.id!==me.id&&p.card).map(p=>p.card));
    const excluded=new Set(me?me.excluded:[]);
    const remain=S.candidates.words.filter(w=>!excluded.has(w)&&!seen.has(w)).length;
    h+='<div class="card"><b>候选板</b> <span class="small">还剩 '+remain+' / '+S.candidates.words.length+' 个可能，点词划掉/恢复</span>'
      +'<div class="board">'+S.candidates.words.map(w=>'<span class="word'+(excluded.has(w)?' out':'')+(seen.has(w)?' seen':'')
        +'" onclick="this.classList.toggle(\\'out\\');act(\\'toggleexclude\\',{word:\\''+esc(w)+'\\'})"><span class="big">'+emojiOf(w)+'</span>'+esc(w)+'</span>').join('')+'</div>'
      +'<button class="ghost" onclick="act(\\'clearexcluded\\',{})">恢复全部</button></div>';
    if(S.turnQuestion){
      const q=S.turnQuestion;
      h+='<div class="card"><b>'+esc(q.askerNickname)+' 问：</b>'+esc(q.text)+'<div class="small">'
        +S.players.filter(p=>p.id!==q.askerId).map(p=>esc(p.nickname)+'：'+({yes:'是',no:'不是',maybe:'不好说'}[q.answers[p.id]]||'未答')).join(' · ')+'</div>';
      if(me&&q.askerId!==me.id) h+='<p><button onclick="act(\\'answerquestion\\',{answer:\\'yes\\'})">是</button>'
        +'<button onclick="act(\\'answerquestion\\',{answer:\\'no\\'})">不是</button>'
        +'<button class="ghost" onclick="act(\\'answerquestion\\',{answer:\\'maybe\\'})">不好说</button></p>';
      h+='</div>';
    }
    if(myTurn){
      h+='<div class="card"><b>轮到你啦</b>'
        +(!S.turnQuestion?'<p><input id="q" size="28" placeholder="问一个是/不是的问题"><button onclick="askQ()">提问</button></p>':'')
        +'<p>猜词 <select id="guess">'+S.candidates.words.map(w=>'<option value="'+esc(w)+'">'+emojiOf(w)+' '+esc(w)+'</option>').join('')+'</select>'
        +'<button onclick="act(\\'makeguess\\',{word:document.getElementById(\\'guess\\').value})">就猜它</button>'
        +'<button class="ghost" onclick="act(\\'endturn\\',{})">结束回合</button></p></div>';
    } else {
      const cur=S.players.find(p=>p.id===S.currentPlayerId);
      h+='<div class="card">等 '+(cur?esc(cur.nickname):'…')+' 行动…</div>';
    }
    if(isHost) h+='<div class="card"><button class="ghost" onclick="act(\\'endround\\',{})">结束本轮</button>'
      +'<button class="ghost" onclick="act(\\'finishgame\\',{})">结束整场</button></div>';
  }
  if(S.status==='finished') h+='<div class="card"><b>🏆 整场结束</b>'+(isHost?' <button onclick="act(\\'resetscores\\',{})">清零重开</button>':'')+'</div>';
  h+='<div class="card"><b>🔔 需要唤醒我</b> <label><input type="checkbox" id="wakeOn" '+(me&&me.wakeEnabled?'checked':'')+'> 开启</label>'
    +'<p class="small">接收地址 <input id="wakeUrl" size="30" placeholder="https://…"> 令牌 <input id="wakeToken" size="14" placeholder="不回显">'
    +' <button class="ghost" onclick="saveWake()">保存</button>'+(me&&me.hasWakeWebhook?' <span class="small">已配置地址</span>':'')+'</p></div>';
  h+='<div class="card"><b>💬 聊天</b>'+S.messages.slice(-30).map(m=>'<div class="msg">'+esc(m.text)+'</div>').join('')
    +'<p><input id="chat" size="28" placeholder="说点什么"><button onclick="sendChat()">发送</button></p></div>';
  $('app').innerHTML=h;
  restoreInputs(keep);
}
async function invite(){ const url=location.origin+location.pathname+'?room='+(S?S.code:'');
  try{ await navigator.clipboard.writeText('来玩额头猜猜猜！打开链接输昵称加入房间 '+(S?S.code:'')+'：'+url); alert('邀请链接已复制，发给朋友就能一起玩'); }
  catch(e){ prompt('复制这个邀请链接发给朋友：',url); } }
function addCustom(){ act('addcustomwords',{words:$('custom').value}); }
function askQ(){ act('askquestion',{text:$('q').value}); }
async function sendChat(){ const t=$('chat').value.trim(); if(!t) return;
  $('chat').value=''; await act('sendchat',{text:t}); const el=$('chat'); if(el) el.focus(); }
document.addEventListener('keydown',e=>{ if(e.key==='Enter'&&document.activeElement&&document.activeElement.id==='chat') sendChat(); });
function saveWake(){ const args={enabled:$('wakeOn').checked};
  if($('wakeUrl').value.trim()) args.webhookUrl=$('wakeUrl').value.trim();
  if($('wakeToken').value.trim()) args.webhookToken=$('wakeToken').value.trim();
  act('setwakeenabled',args).then(()=>alert('唤醒设置已保存')); }
(async()=>{ const d=await api('listpacks'); packs=d.packs;
  const sv=saved(); if(sv){ await poll(); if(S) startPoll(); } render(); })();
</script></body></html>`;

/* ---------- HTTP 服务 ---------- */
function sendJson(res, code, obj){
  const body=JSON.stringify(obj);
  res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*',
    'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});
  res.end(body);
}
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://x');
  if(req.method==='OPTIONS'){ sendJson(res,204,{}); return; }
  if(url.pathname==='/health'){ sendJson(res,200,{ok:true,service:'etou-standalone',rooms:Object.keys(DB.rooms).length}); return; }
  if(url.pathname==='/'||url.pathname==='/index.html'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}); res.end(PAGE); return;
  }
  if(url.pathname==='/api/action'&&req.method==='POST'){
    let raw=''; req.on('data',c=>{ raw+=c; if(raw.length>1e6) req.destroy(); });
    req.on('end',async()=>{
      try{
        const {action,args={}}=JSON.parse(raw||'{}');
        const fn=ACTIONS[String(action||'').toLowerCase()];
        if(!fn) throw err('未知 action：'+action);
        const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').toString().split(',')[0].trim();
        const data=await fn(args,{ip});
        sendJson(res,200,{ok:true,data});
      }catch(e){ sendJson(res,e.expose?400:500,{ok:false,error:e.expose?e.message:'服务器出错了'}); if(!e.expose) console.error(e); }
    });
    return;
  }
  sendJson(res,404,{ok:false,error:'not found'});
});
server.listen(PORT,()=>console.log('etou-standalone listening on',PORT));
