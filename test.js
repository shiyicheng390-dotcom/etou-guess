'use strict';
/* 冒烟测试：node test.js（需先在另一个终端 PORT=3456 DATA_FILE=/tmp/etou-test.json node server.js） */
const BASE = process.env.BASE || 'http://127.0.0.1:3456';
async function api(action, args = {}) {
  const r = await fetch(BASE + '/api/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, args }) });
  const j = await r.json();
  if (!j.ok) throw new Error(action + ' 失败：' + j.error);
  return j.data;
}
function assert(cond, msg) { if (!cond) throw new Error('断言失败：' + msg); console.log('✓', msg); }
(async () => {
  const health = await (await fetch(BASE + '/health')).json();
  assert(health.ok, '健康检查 /health');
  const packs = (await api('listpacks')).packs;
  assert(packs.length === 11 && packs.every(p => p.cards.length === 24), '11 个卡包 × 24 词');

  const a = await api('createroom', { nickname: '小澄', packId: 'cnfood' });
  assert(/^\d{4}$/.test(a.code), '建房得到 4 位房间码 ' + a.code);
  const b = await api('joinroom', { code: a.code, nickname: 'L' });
  assert(b.token && b.token !== a.token, '第二人加入，独立 token');

  // L 开唤醒（不填地址，走轮询）
  await api('setwakeenabled', { code: a.code, token: b.token, enabled: true });
  await api('setwakeenabled', { code: a.code, token: a.token, enabled: true });

  const started = await api('startround', { code: a.code, token: a.token });
  assert(started.state.status === 'playing', '房主开局');
  const aView = (await api('getgamestate', { code: a.code, token: a.token })).state;
  const meA = aView.players.find(p => p.nickname === '小澄');
  const meBfromA = aView.players.find(p => p.nickname === 'L');
  assert(meA.card === null, '看不到自己的卡');
  assert(!!meBfromA.card, '能看到对方的卡：' + meBfromA.card);
  assert(aView.candidates.words.length === 24, '候选板 24 词');
  assert(!aView.packs, 'getgamestate 不返回全部卡包');

  // 小澄先手提问，L 回答
  assert(aView.currentPlayerId === meA.id, '房主先手');
  await api('askquestion', { code: a.code, token: a.token, text: '我额头上的是甜的吗？' });
  let wakes = (await api('listpendingwakes', { code: a.code })).events;
  assert(wakes.some(e => e.type === 'answer_question' && e.targetNickname === 'L' && e.questionText.includes('甜')),
    'answer_question 唤醒事件生成（带问题文本）');
  assert(!JSON.stringify(wakes).includes(a.token) && !JSON.stringify(wakes).includes(b.token), '唤醒事件不带座位 token');
  await api('answerquestion', { code: a.code, token: b.token, answer: 'yes' });
  wakes = (await api('listpendingwakes', { code: a.code })).events;
  assert(wakes.some(e => e.type === 'answers_complete' && e.targetNickname === '小澄'), 'answers_complete 唤醒事件生成');
  const ackTarget = wakes.find(e => e.type === 'answers_complete');
  await api('ackwake', { code: a.code, eventId: ackTarget.id });
  wakes = (await api('listpendingwakes', { code: a.code })).events;
  assert(!wakes.some(e => e.id === ackTarget.id), 'ackwake 后不再返回');

  // 小澄猜错一次（猜 L 的卡必然不是自己的，除非同卡——发卡不重复，所以必错）
  const wrong = await api('makeguess', { code: a.code, token: a.token, word: meBfromA.card });
  assert(wrong.correct === false && wrong.swell === 1, '猜错膨胀 1/3');
  let st = (await api('getgamestate', { code: a.code, token: b.token })).state;
  assert(st.currentPlayerId === st.players.find(p => p.nickname === 'L').id, '回合轮到 L');
  wakes = (await api('listpendingwakes', { code: a.code })).events;
  assert(wakes.some(e => e.type === 'your_turn' && e.targetNickname === 'L'), 'your_turn 唤醒事件生成');

  // L 猜对自己的卡（从小澄视角知道 L 的卡）
  const right = await api('makeguess', { code: a.code, token: b.token, word: meBfromA.card });
  assert(right.correct === true && right.points === 3, '猜对 +3 分（零膨胀）');

  // 自定义词库
  const c = await api('createroom', { nickname: 'Ong' });
  await api('joinroom', { code: c.code, nickname: '妹妹' });
  const add = await api('addcustomwords', { code: c.code, token: c.token, words: 'Load 五条悟 佐助 小澄 画画接龙 额头猜猜猜 圣诞夜 冬至 雪人 企鹅 月亮 墨镜 Load' });
  assert(add.added === 12 && add.skipped === 1, '自定义词库批量加词+去重');
  await api('setusecustom', { code: c.code, token: c.token, useCustom: true });
  const customStart = await api('startround', { code: c.code, token: c.token });
  assert(customStart.state.candidates.words.length === 12, '12 个纯自定义开局');

  // 聊天 + 候选板排除
  await api('sendchat', { code: a.code, token: a.token, text: '好难猜' });
  const ex = await api('toggleexclude', { code: a.code, token: a.token, word: '火锅' });
  assert(ex.excluded.includes('火锅'), '候选板划掉');

  console.log('\n全部冒烟测试通过 ✅');
})().catch(e => { console.error('❌', e.message); process.exit(1); });
