require('./env'); // يقرأ .env
/*
 * Giveaway Bot | بوت قيف أواي
 * discord.js v14
 * الأوامر: /gstart /gend /greroll /glist /help
 */
const fs = require('fs');

/* حفظ مؤجّل وآمن: يجمّع الكتابات (مرة كل 3 ثواني كحد أقصى) بدل إعادة كتابة الملف كاملاً مع كل حدث، ويحفظ فوراً عند الإغلاق */
const saveLater = (() => {
  const timers = new Map(), pend = new Map();
  const flush = f => { const g = pend.get(f); if (!g) return; pend.delete(f); try { fs.writeFileSync(f + '.tmp', JSON.stringify(g())); fs.renameSync(f + '.tmp', f); } catch (e) { console.error('save failed:', e.message); } };
  process.on('exit', () => { for (const f of [...pend.keys()]) flush(f); });
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(0));
  return (f, get, ms = 3000) => { pend.set(f, get); if (!timers.has(f)) timers.set(f, setTimeout(() => { timers.delete(f); flush(f); }, ms).unref()); };
})();

const path = require('path');
const {
  Client, GatewayIntentBits, Events, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  MessageFlags, PermissionFlagsBits: P, Options
} = require('discord.js');

/* تقليل استهلاك الذاكرة: ما نخزّن إلا اللي يحتاجه البوت فعلاً */
const LEAN = {
  makeCache: Options.cacheWithLimits({ MessageManager: 0, GuildEmojiManager: 0, GuildStickerManager: 0, StageInstanceManager: 0, GuildScheduledEventManager: 0, GuildInviteManager: 0, GuildBanManager: 0, PresenceManager: 0, ReactionManager: 0, ReactionUserManager: 0, GuildMemberManager: { maxSize: 100, keepOverLimit: m => m.id === m.client.user?.id } }),
  sweepers: { users: { interval: 3600, filter: () => u => u.id !== u.client.user?.id } },
};

const { defs } = require('./commands');
const { parseDuration, shuffle, clamp, mention } = require('./utils');

/* ───────────── الإعدادات ───────────── */
const PLACEHOLDER = 'ضع توكن البوت هنا';
let config = {};
try {
  config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
} catch (e) {
  console.log('⚠️ تعذّرت قراءة config.json، سيتم استخدام القيم الافتراضية:', e.message);
}
const TOKEN = process.env.DISCORD_TOKEN || config.token;
const EMOJI = String(config.emoji || '🎉');
const COLOR = /^#?[0-9a-f]{6}$/i.test(config.color || '') ? parseInt(String(config.color).replace('#', ''), 16) : 0x5865f2;

/* مظهر خاص لكل سيرفر (يُضبط بأمر /gsettings ويُحفظ في settings.json) — وإلا نستخدم قيم config.json */
const SETTINGS_FILE = path.join(__dirname, 'settings.json');
let settings = {};
try { settings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')); } catch { /* لا يوجد ملف بعد */ }
const saveSettings = () => saveLater(SETTINGS_FILE, () => settings);
const emojiOf = gid => settings[gid]?.emoji || EMOJI;
const colorOf = gid => (Number.isInteger(settings[gid]?.color) ? settings[gid].color : COLOR);
const EMOJI_RE = /^(?:\p{Extended_Pictographic}(?:\ufe0f|\u200d\p{Extended_Pictographic})*|<a?:\w{2,32}:\d{17,20}>)$/u;
const ENDED_COLOR = 0x747f8d;
const KEEP_MS = 7 * 864e5;        // نحتفظ بالقيف أواي المنتهية 7 أيام لإعادة السحب

if (!TOKEN || TOKEN === PLACEHOLDER) {
  console.log('❌ ضع توكن البوت في config.json (الحقل token) أو في متغير البيئة DISCORD_TOKEN');
  process.exit(1);
}

/* ───────────── التخزين (data.json) ───────────── */
const DATA_FILE = path.join(__dirname, 'data.json');
let data = { giveaways: {} };
try {
  const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  data.giveaways = raw.giveaways || {};
} catch { /* أول تشغيل */ }

function save() { saveLater(DATA_FILE, () => data); }

/* ───────────── العميل ───────────── */
const client = new Client({ ...LEAN, intents: [GatewayIntentBits.Guilds] });
const EPH = MessageFlags.Ephemeral;
const errReply = t => ({ content: '❌ ' + t, flags: EPH });
const ts = ms => Math.floor(ms / 1000);

const joinRow = (disabled, gid) => new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId('gw_join').setLabel('دخول / Enter').setEmoji(emojiOf(gid)).setStyle(ButtonStyle.Primary).setDisabled(disabled)
);

function giveawayEmbed(g) {
  const e = new EmbedBuilder().setTitle(`${emojiOf(g.guildId)} ${g.prize}`);
  const lines = [];
  if (!g.ended) {
    lines.push(`اضغط الزر للدخول، واضغطه مرة ثانية للانسحاب.`);
    lines.push('', `⏰ ينتهي: <t:${ts(g.endsAt)}:R> (<t:${ts(g.endsAt)}:f>)`);
  } else {
    lines.push(`⏰ انتهى: <t:${ts(g.endsAt)}:f>`);
    lines.push(g.winnerIds.length ? `🏆 ${g.winnerIds.length > 1 ? 'الفائزون' : 'الفائز'}: ${mention(g.winnerIds)}` : '😔 ما فيه مشاركين مؤهلين');
  }
  lines.push(`👑 المضيف: <@${g.hostId}>`, `🎯 عدد الفائزين: **${g.winners}**`, `👥 المشاركون: **${g.entries.length}**`);
  if (g.roleId) lines.push(`🔒 الرتبة المطلوبة: <@&${g.roleId}>`);
  return e.setDescription(lines.join('\n')).setColor(g.ended ? ENDED_COLOR : colorOf(g.guildId)).setFooter({ text: g.ended ? 'Giveaway ended' : 'Giveaway' });
}

async function fetchMessage(g, id) {
  const ch = await client.channels.fetch(g.channelId).catch(() => null);
  if (!ch || !ch.isTextBased()) return { ch: null, msg: null };
  return { ch, msg: await ch.messages.fetch(id).catch(() => null) };
}

/* تحديث عداد المشاركين (مع تأخير 3 ثواني لتفادي حدود ديسكورد) */
const pending = new Set();
function scheduleRefresh(id) {
  if (pending.has(id)) return;
  pending.add(id);
  setTimeout(async () => {
    pending.delete(id);
    const g = data.giveaways[id];
    if (!g) return;
    const { msg } = await fetchMessage(g, id);
    if (msg) msg.edit({ embeds: [giveawayEmbed(g)], components: [joinRow(g.ended, g.guildId)] }).catch(() => {});
  }, 3000);
}

/* سحب فائزين: عشوائي، ويتجاهل البوتات ومن غادر السيرفر ومن فقد الرتبة المطلوبة */
async function draw(g, count, exclude = []) {
  const guild = await client.guilds.fetch(g.guildId).catch(() => null);
  if (!guild) return [];
  const skip = new Set(exclude), winners = [];
  const pool = shuffle(g.entries).filter(u => !skip.has(u));
  for (let k = 0; k < pool.length && winners.length < count; k += 20) { /* دفعات من 20 بدل طلب لكل عضو لحاله */
    const batch = await Promise.all(pool.slice(k, k + 20).map(uid => guild.members.fetch(uid).catch(() => null)));
    for (const m of batch) {
      if (winners.length >= count) break;
      if (!m || m.user.bot) continue;
      if (g.roleId && !m.roles.cache.has(g.roleId)) continue;
      winners.push(m.id);
    }
  }
  return winners;
}

const finishing = new Set();
async function finish(id) {
  const g = data.giveaways[id];
  if (!g || g.ended || finishing.has(id)) return false;
  finishing.add(id);
  try {
    g.winnerIds = await draw(g, g.winners);
    g.ended = true;
    save();
    const { ch, msg } = await fetchMessage(g, id);
    if (msg) await msg.edit({ embeds: [giveawayEmbed(g)], components: [joinRow(true, g.guildId)] }).catch(() => {});
    if (ch) {
      const text = g.winnerIds.length
        ? `${emojiOf(g.guildId)} مبروك ${mention(g.winnerIds)}! فزت بـ **${g.prize}**`
        : `😔 انتهى القيف أواي على **${g.prize}** وما فيه مشاركين مؤهلين.`;
      await ch.send({ content: text, reply: msg ? { messageReference: msg.id, failIfNotExists: false } : undefined, allowedMentions: { users: g.winnerIds } }).catch(() => {});
    }
    return true;
  } finally {
    finishing.delete(id);
  }
}

/* مؤقت: ينهي القيف أواي المنتهية (يشتغل أيضاً بعد إعادة تشغيل البوت) ويحذف القديمة */
setInterval(() => {
  const now = Date.now();
  for (const [id, g] of Object.entries(data.giveaways)) {
    if (!g.ended && g.endsAt <= now) finish(id).catch(e => console.error('❌ فشل إنهاء القيف أواي:', e.message));
    else if (g.ended && now - g.endsAt > KEEP_MS) { delete data.giveaways[id]; save(); }
  }
}, 5000);

/* ───────────── الجاهزية ───────────── */
client.once(Events.ClientReady, async c => {
  console.log(`✅ ${c.user.tag} شغال على ${c.guilds.cache.size} سيرفر`);
  try {
    await c.application.commands.set(defs);
    console.log('✅ تم تسجيل الأوامر');
  } catch (e) {
    console.error('❌ فشل تسجيل الأوامر:', e.message);
  }
});

/* ───────────── التفاعلات ───────────── */
client.on(Events.InteractionCreate, async i => {
  try {
    if (i.isButton() && i.customId === 'gw_join') return await onJoin(i);
    if (!i.isChatInputCommand()) return;
    if (!i.inGuild()) return i.reply(errReply('الأوامر تشتغل داخل السيرفر فقط'));
    if (i.commandName === 'help') return await onHelp(i);
    if (!i.memberPermissions.has(P.ManageGuild)) return i.reply(errReply('تحتاج صلاحية Manage Server'));
    if (i.commandName === 'gstart') return await onStart(i);
    if (i.commandName === 'gend') return await onEnd(i);
    if (i.commandName === 'greroll') return await onReroll(i);
    if (i.commandName === 'glist') return await onList(i);
    if (i.commandName === 'gsettings') return await onSettings(i);
  } catch (e) {
    console.error('❌ خطأ في التفاعل:', e);
    const r = errReply('صار خطأ غير متوقع');
    if (i.replied || i.deferred) i.followUp(r).catch(() => {}); else i.reply(r).catch(() => {});
  }
});

async function onJoin(i) {
  const g = data.giveaways[i.message.id];
  if (!g || g.ended) return i.reply(errReply('هذا القيف أواي انتهى'));
  if (g.roleId && !i.member.roles.cache.has(g.roleId)) return i.reply(errReply(`تحتاج الرتبة <@&${g.roleId}> للدخول`));
  const idx = g.entries.indexOf(i.user.id);
  if (idx === -1) g.entries.push(i.user.id); else g.entries.splice(idx, 1);
  save();
  scheduleRefresh(i.message.id);
  return i.reply({ content: idx === -1 ? `${emojiOf(g.guildId)} تم تسجيلك في القيف أواي! حظاً موفقاً` : '↩️ تم سحب مشاركتك', flags: EPH });
}

async function onStart(i) {
  const prize = i.options.getString('prize', true).trim();
  const ms = parseDuration(i.options.getString('duration', true));
  if (!ms) return i.reply(errReply('المدة غير صحيحة. أمثلة: `30s` `10m` `2h` `1d` `1h30m` (من 10 ثواني إلى 30 يوم)'));
  const winners = clamp(i.options.getInteger('winners'), 1, 1, 20);
  const role = i.options.getRole('role');
  const ch = i.options.getChannel('channel') || i.channel;
  const need = [P.ViewChannel, P.SendMessages, P.EmbedLinks];
  if (!ch || !ch.permissionsFor(i.guild.members.me)?.has(need)) return i.reply(errReply('البوت يحتاج View Channel و Send Messages و Embed Links في هذا الروم'));
  const active = Object.values(data.giveaways).filter(g => g.guildId === i.guildId && !g.ended).length;
  if (active >= 25) return i.reply(errReply('وصلت الحد الأقصى (25 قيف أواي شغال)'));

  const g = { guildId: i.guildId, channelId: ch.id, prize, hostId: i.user.id, winners, roleId: role ? role.id : null, endsAt: Date.now() + ms, entries: [], winnerIds: [], ended: false };
  const msg = await ch.send({ embeds: [giveawayEmbed(g)], components: [joinRow(false, g.guildId)] });
  data.giveaways[msg.id] = g;
  save();
  return i.reply({ content: `✅ بدأ القيف أواي في <#${ch.id}> — [الرسالة](${msg.url}) (الآي دي: \`${msg.id}\`)`, flags: EPH });
}

const ownGiveaway = (i, id) => { const g = data.giveaways[String(id).trim()]; return g && g.guildId === i.guildId ? g : null; };

async function onEnd(i) {
  const id = i.options.getString('id', true).trim();
  const g = ownGiveaway(i, id);
  if (!g) return i.reply(errReply('ما لقيت قيف أواي بهذا الآي دي'));
  if (g.ended) return i.reply(errReply('هذا القيف أواي منتهي أصلاً. استخدم /greroll لسحب فائز جديد'));
  await i.deferReply({ flags: EPH });
  await finish(id);
  return i.editReply('✅ تم إنهاء القيف أواي');
}

async function onReroll(i) {
  const id = i.options.getString('id', true).trim();
  const g = ownGiveaway(i, id);
  if (!g) return i.reply(errReply('ما لقيت قيف أواي بهذا الآي دي (يُحتفظ بالمنتهية 7 أيام)'));
  if (!g.ended) return i.reply(errReply('القيف أواي ما انتهى بعد. استخدم /gend لإنهائه'));
  await i.deferReply({ flags: EPH });
  const fresh = await draw(g, clamp(i.options.getInteger('count'), 1, 1, 20), g.winnerIds);
  if (!fresh.length) return i.editReply('❌ ما فيه مشاركين مؤهلين آخرين');
  g.winnerIds = [...g.winnerIds, ...fresh];
  save();
  const { ch, msg } = await fetchMessage(g, id);
  if (msg) msg.edit({ embeds: [giveawayEmbed(g)] }).catch(() => {});
  if (ch) await ch.send({ content: `🔁 إعادة سحب! مبروك ${mention(fresh)} — فزت بـ **${g.prize}**`, allowedMentions: { users: fresh } }).catch(() => {});
  return i.editReply('✅ تمت إعادة السحب');
}

async function onList(i) {
  const list = Object.entries(data.giveaways).filter(([, g]) => g.guildId === i.guildId && !g.ended);
  if (!list.length) return i.reply({ content: 'ما فيه قيف أواي شغال حالياً', flags: EPH });
  const lines = list.slice(0, 25).map(([id, g]) => `• **${g.prize}** — [الرسالة](https://discord.com/channels/${g.guildId}/${g.channelId}/${id}) — ينتهي <t:${ts(g.endsAt)}:R> — 👥 ${g.entries.length}`);
  return i.reply({ embeds: [new EmbedBuilder().setColor(colorOf(i.guildId)).setTitle('القيف أواي الشغالة').setDescription(lines.join('\n'))], flags: EPH });
}

async function onSettings(i) {
  const gid = i.guildId, colorIn = i.options.getString('color'), emojiIn = i.options.getString('emoji'), reset = i.options.getBoolean('reset');
  let changed = false;
  if (reset) { delete settings[gid]; changed = true; }
  else {
    const s = (settings[gid] ||= {});
    if (colorIn) {
      if (!/^#?[0-9a-f]{6}$/i.test(colorIn.trim())) return i.reply(errReply('اللون لازم يكون بصيغة HEX مثل `#ff8800`'));
      s.color = parseInt(colorIn.trim().replace('#', ''), 16); changed = true;
    }
    if (emojiIn) {
      if (!EMOJI_RE.test(emojiIn.trim())) return i.reply(errReply('الإيموجي غير صالح. استخدم إيموجي عادي مثل 🎁 أو إيموجي سيرفر مثل `<:name:123456789012345678>`'));
      s.emoji = emojiIn.trim(); changed = true;
    }
    if (!Object.keys(s).length) delete settings[gid];
  }
  if (changed) saveSettings();
  const hex = '#' + colorOf(gid).toString(16).padStart(6, '0');
  const e = new EmbedBuilder().setColor(colorOf(gid)).setTitle(`${emojiOf(gid)} ${changed ? 'تم حفظ المظهر' : 'مظهر القيف أواي'}`)
    .setDescription(`الإيموجي: ${emojiOf(gid)}\nاللون: \`${hex}\`\n\nالقيف أواي الجديدة تستخدم هذا المظهر، والشغالة تتحدّث تلقائياً.`);
  return i.reply({ embeds: [e], flags: EPH });
}

async function onHelp(i) {
  const e = new EmbedBuilder().setColor(colorOf(i.guildId)).setTitle(`${emojiOf(i.guildId)} Giveaway Bot`).setDescription([
    '`/gstart` بدء قيف أواي (الجائزة، المدة، عدد الفائزين، الروم، رتبة مطلوبة)',
    '`/gend` إنهاء قيف أواي الآن',
    '`/greroll` إعادة سحب فائز جديد',
    '`/glist` عرض القيف أواي الشغالة',
    '`/gsettings` تغيير لون وإيموجي القيف أواي في سيرفرك',
    '',
    'الأوامر الإدارية تحتاج صلاحية **Manage Server**.'
  ].join('\n'));
  return i.reply({ embeds: [e], flags: EPH });
}

client.on(Events.Error, e => console.error('❌ Client error:', e.message));
process.on('unhandledRejection', e => console.error('❌ Unhandled:', e));
client.login(TOKEN).catch(e => { console.error('❌ فشل تسجيل الدخول (تأكد من التوكن):', e.message); process.exit(1); });
