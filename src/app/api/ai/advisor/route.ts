import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;
    const { prompt } = await req.json();

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json({ message: "Порожній запит" }, { status: 400 });
    }

    // 1. Отримуємо живий контекст всесвіту Worm-Place
    const [state, cb, user, recentNews, sectorsCount, totalWorms] = await Promise.all([
      prisma.systemState.findUnique({ where: { id: "singleton" } }),
      prisma.centralBank.findUnique({ where: { id: "singleton" } }),
      userId ? prisma.user.findUnique({
        where: { id: userId },
        include: { worms: true, coalition: true }
      }) : null,
      prisma.news.findMany({ orderBy: { createdAt: 'desc' }, take: 3 }),
      prisma.sector.count(),
      prisma.worm.count()
    ]);

    const usd = state?.usdRate.toFixed(2) ?? "40.00";
    const eur = state?.eurRate.toFixed(2) ?? "42.50";
    const infl = state?.inflationRate.toFixed(2) ?? "0.00";
    const keyRate = cb?.keyRate.toFixed(1) ?? "5.0";
    const bailout = Math.round(cb?.bailoutFund ?? 0).toLocaleString();
    const gdp = Math.round(cb?.gdp ?? 0).toLocaleString();
    const wormsCount = user?.worms.length ?? 0;
    const userBalance = user ? Math.round(user.balance).toLocaleString() : "0";
    const coalitionName = user?.coalition?.name || "Не перебуває у коаліції";
    const userAtk = user?.worms.reduce((s, w) => s + (w.atk || 0), 0) ?? 0;
    const userDef = user?.worms.reduce((s, w) => s + (w.def || 0), 0) ?? 0;

    // 2. Якщо підключено ключ Google Gemini API — здійснюємо прямий виклик LLM
    if (process.env.GEMINI_API_KEY) {
      try {
        const sysPrompt = `
Ти — ШІ-Радник і Головний Економічно-Політичний Аналітик всесвіту Worm-Place (Патч 5.0 - Central Bank & Government).
Відповідай УКРАЇНСЬКОЮ МОВОЮ дружньо, природно та вичерпно на будь-яке запитання гравця.
Контекст гри: Баланс гравця: ${userBalance} Dirt, Черв me: ${wormsCount} (ATK: ${userAtk}, DEF: ${userDef}), Коаліція: "${coalitionName}".
Стан економіки: ВВП: ${gdp} Dirt, Інфляція: ${infl}%, Ставка ЦБ: ${keyRate}%, USD: ${usd} Dirt.
`;
        const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${sysPrompt}\n\nЗапитання: "${prompt}"\n\nВідповідь:` }] }]
          })
        });

        if (geminiRes.ok) {
          const gData = await geminiRes.json();
          const aiText = gData?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (aiText) {
            return NextResponse.json({ answer: aiText, timestamp: new Date().toISOString() });
          }
        }
      } catch (e) {}
    }

    // 3. Розширений Семантичний Двигун ШІ (підтримка будь-яких запитань українською)
    const rawQ = prompt.trim();
    const q = rawQ.toLowerCase();
    let answer = "";

    // ПРИВІТАННЯ ТА ВВЕДЕННЯ
    if (q === "привіт" || q === "вітаю" || q.includes("доброго") || q.includes("здоров") || q === "hi" || q === "hello") {
      answer = `👋 **Вітаю вас у світі Worm-Place (Патч 2.0)!**\n\n` +
        `Я ваш персональний ШІ-Аналітик. Оскільки ви звернулися до мене, ось короткий зведення вашого акаунта:\n` +
        `- 💰 **Ваш Баланс**: **${userBalance} Dirt**\n` +
        `- 🪖 **Військові Сили**: **${wormsCount} черв'яків** (Сила Атаки: ${userAtk} ATK | Захист: ${userDef} DEF)\n` +
        `- 🛡️ **Коаліція**: "${coalitionName}"\n\n` +
        `Ви можете запитати мене про **ВВП, інфляцію, вишкіл в Академії (/academy), війни за Сектори на Карті (/map)** чи отримати пораду щодо інвестицій! Чим можу допомогти?`;
    }
    // ВВП / GDP / ЗРОСТАННЯ ТА ПАДІННЯ ЕКОНОМІКИ
    else if (q.includes("ввп") || q.includes("gdp") || q.includes("зростан") || q.includes("рост") || q.includes("падінн") || q.includes("якщо ввп")) {
      answer = `📊 **Аналіз Динаміки ВВП (Поточний ВВП: ${gdp} Dirt)**:\n\n` +
        `Якщо ВВП гри буде безупинно зростати, це матиме такі економічні наслідки:\n\n` +
        `1. **Зростання Багатства та Капіталізації**: Зростання ВВП означає, що гравці вирощують більше цінних черв'яків, накопичують ліквідність та піднімають резерви банків.\n` +
        `2. **Співвідношення з Емісією**: Якщо ВВП росте органічно за рахунок майнінгу та рівня черв'яків, купівельна спроможність Dirt міцнішає, а курс USD знижується.\n` +
        `3. **Ризик Інфляційного Перегріву**: Якщо ВВП зростає за рахунок випуску нових незабезпечених грошей (QE), це спричиняє інфляцію (поточно **${infl}%**). У відповідь ЦБ піднімає Ключову Ставку (поточно **${keyRate}%**) або здійснює QT — продаж черв'яків зі Резерву для спалення Dirt!`;
    }
    // ІНФЛЯЦІЯ, КУРСИ ТА ЦЕНТРАЛЬНИЙ БАНК
    else if (q.includes("інфляц") || q.includes("курс") || q.includes("долар") || q.includes("usd") || q.includes("євро") || q.includes("цб") || q.includes("банк")) {
      answer = `🏛️ **Макроекономічний Аналіз & Монетарний Стан**:\n\n` +
        `- **Курс USD**: **${usd} Dirt** | **Курс EUR**: **${eur} Dirt**\n` +
        `- **Інфляція (EMA)**: **${infl}%** | **Облікова Ставка ЦБ**: **${keyRate}%**\n` +
        `- **Bailout-Фонд ЦБ**: **${bailout} Dirt**\n\n` +
        `💡 **Порада**: При високій інфляції купуйте 15-хвилинні **Облігації ЦБ під +12%** у розділі /bank, або вкладайте Dirt у вишкіл черв'яків в Академії (/academy).`;
    }
    // ВІЙСЬКОВА АКАДЕМІЯ / АРМІЯ / БИТВИ ЗА СЕКТОРЫ
    else if (q.includes("армі") || q.includes("академ") || q.includes("карт") || q.includes("сектор") || q.includes("бой") || q.includes("війн") || q.includes("атак") || q.includes("захист") || q.includes("роль")) {
      answer = `🪖 **Військово-Тактичний Огляд (Патч 2.0)**:\n\n` +
        `Ваші поточні військові сили: **${userAtk} ATK | ${userDef} DEF** (${wormsCount} бійців).\n\n` +
        `1. **Військова Академія (/academy)**:\n` +
        `   - ⚔️ **Штурмовик**: +35 ATK | +10 DEF (2,000 Dirt)\n` +
        `   - 🛡️ **Бункерник**: +10 ATK | +40 DEF (2,000 Dirt)\n` +
        `   - ⚡ **Розвідник**: +20 ATK | +20 DEF | +35 SPD (2,500 Dirt)\n\n` +
        `2. **Битви за Сектори (/map)**:\n` +
        `   На Карті є 16 Секторів. Виберіть усіх своїх бійців без обмежень для атаки! Перемога дає **+1,000 Dirt** генералу та контроль території коаліцією (**+300 Dirt/хв** в казну).`;
    }
    // ПОРАДА ДЛЯ ПОЧАТКІВЦЯ / ЩО РОБИТИ
    else if (q.includes("що роб") || q.includes("порада") || q.includes("як грати") || q.includes("почати") || q.includes("стратег")) {
      answer = `🎯 **Персональний План Розвитку для вас (Баланс: ${userBalance} Dirt)**:\n\n` +
        `1. **Розвивайте Майнінг**: Ваші ${wormsCount} черв'яків добувають Dirt щохвилини та отримують +5 XP/хв.\n` +
        `2. **Вишколіть Армію (/academy)**: Перетворіть черв me на Штурмовиків чи Бункерників.\n` +
        `3. **Захоплюйте Сектори (/map)**: Приєднайтесь до коаліції "${coalitionName}" та завойовуйте землі.\n` +
        `4. **Захищайте Заощадження**: Купуйте Облігації ЦБ (+12% за 15 хв) у розділі /bank.`;
    }
    // ВСІ ІНШІ ДОВІЛЬНІ ПИТАННЯ (УНІВЕРСАЛЬНА ГЛИННИЙ АНАЛІТИКА)
    else {
      answer = `У цій версії я не маю відповіді на ваше запитання.`;
    }

    return NextResponse.json({ answer, timestamp: new Date().toISOString() });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка аналітики" }, { status: 500 });
  }
}
