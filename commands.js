/* تعريف الأوامر | slash commands */
const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');

const admin = PermissionFlagsBits.ManageGuild;

const commands = [
  new SlashCommandBuilder()
    .setName('gstart').setDescription('بدء قيف أواي جديد | Start a giveaway')
    .setDefaultMemberPermissions(admin).setDMPermission(false)
    .addStringOption(o => o.setName('prize').setDescription('الجائزة | Prize').setRequired(true).setMaxLength(200))
    .addStringOption(o => o.setName('duration').setDescription('المدة: 30s / 10m / 2h / 1d / 1w').setRequired(true))
    .addIntegerOption(o => o.setName('winners').setDescription('عدد الفائزين (الافتراضي 1)').setMinValue(1).setMaxValue(20))
    .addChannelOption(o => o.setName('channel').setDescription('الروم (الافتراضي الروم الحالي)').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement))
    .addRoleOption(o => o.setName('role').setDescription('رتبة مطلوبة للدخول | Required role')),
  new SlashCommandBuilder()
    .setName('gend').setDescription('إنهاء قيف أواي الآن | End a giveaway now')
    .setDefaultMemberPermissions(admin).setDMPermission(false)
    .addStringOption(o => o.setName('id').setDescription('آي دي رسالة القيف أواي').setRequired(true)),
  new SlashCommandBuilder()
    .setName('greroll').setDescription('إعادة سحب فائز جديد | Reroll winners')
    .setDefaultMemberPermissions(admin).setDMPermission(false)
    .addStringOption(o => o.setName('id').setDescription('آي دي رسالة القيف أواي').setRequired(true))
    .addIntegerOption(o => o.setName('count').setDescription('عدد الفائزين الجدد (الافتراضي 1)').setMinValue(1).setMaxValue(20)),
  new SlashCommandBuilder()
    .setName('glist').setDescription('عرض القيف أواي الشغالة | List active giveaways')
    .setDefaultMemberPermissions(admin).setDMPermission(false),
  new SlashCommandBuilder()
    .setName('gsettings').setDescription('تغيير لون وإيموجي القيف أواي (بدون خيارات = عرض المظهر الحالي)')
    .addStringOption(o => o.setName('color').setDescription('اللون بصيغة HEX مثل #ff8800').setMaxLength(7))
    .addStringOption(o => o.setName('emoji').setDescription('الإيموجي (عادي أو إيموجي من السيرفر)').setMaxLength(60))
    .addBooleanOption(o => o.setName('reset').setDescription('إرجاع المظهر الافتراضي'))
    .setDefaultMemberPermissions(admin).setDMPermission(false),
  new SlashCommandBuilder()
    .setName('help').setDescription('عرض أوامر البوت | Show commands').setDMPermission(false)
];

module.exports = { commands, defs: commands.map(c => c.toJSON()) };
