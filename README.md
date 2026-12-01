# Giveaway Bot — Fast & Fair Discord Giveaways

> A Discord giveaway bot: a join/leave button with a live entry counter, multiple winners, an optional required role, end and reroll with one command, and it keeps running after a restart. No privileged intents needed. It also has /gsettings to change the giveaway color and emoji per server.

[🌐 Live page / صفحة المشروع](https://ahmadds.qzz.io/w/giveaway-bot) · [⬇️ Download / تحميل](https://ahmadds.qzz.io/files/giveaway_bot.zip)

**Version:** 1.1.0  
**Language:** JavaScript  
`Discord` `Bot` `JavaScript` `Node.js` `Giveaway` `discord.js` `Slash Commands` `Dark Studio`

## 🚀 Setup
1. Download the project and extract it, then install Node.js (v18 or newer) on your PC, or make sure it's on your hosting
2. From the Discord Developer Portal, create a bot and copy its token (no privileged intents needed)
3. Open `config.json` and replace `ضع توكن البوت هنا` ("put the bot token here") with your bot token
4. Open a terminal in the project folder (type `cmd` in the folder's address bar and press Enter), then install the packages with the {{Install packages command}}
5. Start the bot with the {{Run command}}
6. Invite the bot (bot + applications.commands) with View Channels, Send Messages, Embed Links and Read Message History
7. In your server run `/gstart` and choose the prize, duration (e.g. `30m`, `2h`, `1d`) and number of winners; use `/gend` to end it and `/greroll` to pick new winners (requires Manage Server)
8. Change the giveaway color and emoji for your server with /gsettings.

```bash
# Install packages command
npm install
# Run command
node index.js
```

## 🚀 طريقة التشغيل
1. نزّل المشروع وفك الضغط عنه، وثبّت Node.js (الإصدار 18 أو أحدث) على جهازك أو تأكد إنه مثبت على الاستضافة
2. من Discord Developer Portal أنشئ بوت وانسخ التوكن (ما تحتاج تفعيل أي Intent)
3. افتح `config.json` وضع التوكن مكان "ضع توكن البوت هنا"
4. افتح الـ cmd داخل مجلد المشروع (اكتب cmd في شريط عنوان المجلد واضغط Enter)، ثم نزّل الحزم عن طريق {{أمر تثبيت الحزم}}
5. شغّل البوت عن طريق {{أمر التشغيل}}
6. ادعُ البوت (bot + applications.commands) بصلاحيات View Channels و Send Messages و Embed Links و Read Message History
7. في السيرفر اكتب /gstart واختر الجائزة والمدة (مثل 30m أو 2h أو 1d) وعدد الفائزين، و /gend للإنهاء و /greroll لإعادة السحب (تحتاج صلاحية Manage Server)
8. غيّر لون وإيموجي القيف أواي لسيرفرك بأمر /gsettings.

## 📝 بالعربي

**بوت قيف أواي**

بوت قيف أواي (سحوبات) لديسكورد: زر دخول وانسحاب بعداد مشاركين يتحدث تلقائياً، عدة فائزين، رتبة مطلوبة للدخول، إنهاء وإعادة سحب بأمر واحد، ويكمل بعد إعادة تشغيل البوت. ما يحتاج أي Intent خاص. وفيه أمر /gsettings لتغيير لون وإيموجي القيف أواي لكل سيرفر.

---
Made with ❤️ — more projects at https://ahmadds.qzz.io

📦 [All versions / كل الإصدارات](https://github.com/lnmx7/giveaway-bot/releases)
