"use client";

import { useState } from "react";
import Link from "next/link";

export default function GuidePage() {
  const [activeTab, setActiveTab] = useState<string>("patch7");

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1000px", margin: "0 auto", padding: "1rem" }}>
      <h2>📖 Повний Економічний & Політичний Довідник (Патч 7.0)</h2>
      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
        Офіційні правила гри: Реальна Демократія, Вибори Гравців, Парламент, Петиції, Імпічмент, Декрети з реальними ефектами, Динамічна цінова модель, Монетарна політика ЦБ.
      </p>

      {/* Навігаційні вкладки довідника */}
      <div style={{
        display: "flex", gap: "0.5rem", overflowX: "auto", marginTop: "1.5rem", paddingBottom: "0.5rem",
        WebkitOverflowScrolling: "touch"
      }}>
        {[
          { id: "patch7", label: "🗳️ Патч 7: Реальна Демократія" },
          { id: "patch6", label: "🏛️ Патч 6: Велика Економіка" },
          { id: "cb5", label: "💱 Реальний ЦБ & ЗВР (Патч 5)" },
          { id: "gov4", label: "🏛️ Уряд & ШІ-Президент (Патч 4)" },
          { id: "military", label: "🪖 Академія & Війни" },
          { id: "overview", label: "⏱️ Часовий Цикл & Тіки" },
          { id: "money", label: "💰 Грошова Маса M2" },
          { id: "centralbank", label: "🏛️ Монетарна Політика ЦБ" },
          { id: "banks", label: "🏦 Комерційні Банки & RRR" },
          { id: "coalitions", label: "🛡️ Коаліції & Лідери" },
          { id: "tips", label: "💡 Стратегії Гравців" },
        ].map(tab => (
          <button
            key={tab.id}
            className={`btn ${activeTab === tab.id ? "" : "btn-secondary"}`}
            onClick={() => setActiveTab(tab.id)}
            style={{ whiteSpace: "nowrap", fontSize: "0.82rem", padding: "8px 14px" }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ЗМІСТ ДОЗВІДНИКА */}
      <div style={{ marginTop: "1.5rem" }}>

        {/* === ПАТЧ 7: РЕАЛЬНА ДЕМОКРАТІЯ === */}
        {activeTab === "patch7" && (
          <div className="glass-panel" style={{ padding: "1.8rem", borderLeft: "4px solid #8b5cf6" }}>
            <h3 style={{ color: "#8b5cf6", margin: "0 0 1rem" }}>🗳️ Патч 7: Реальна Демократія — Повна Політична Система</h3>
            <p style={{ lineHeight: "1.6", color: "var(--text-main)" }}>
              У <b>Патчі 7.0</b> політична система гри повністю перероблена. Тепер гравці можуть балотуватися в президенти, голосувати на чесних виборах із другим туром, формувати Парламент, подавати петиції та ініціювати імпічмент.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>🗳️ 1. Виборчий Цикл (72 години = 3 дні):</h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "0.8rem", marginTop: "0.8rem" }}>
              <div style={{ background: "rgba(139,92,246,0.08)", padding: "0.8rem", borderRadius: "10px", border: "1px solid rgba(139,92,246,0.3)" }}>
                <b style={{ color: "#8b5cf6" }}>📝 Реєстрація (12 год)</b>
                <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  Гравці реєструються кандидатами. Застава: <b>10,000 Dirt</b> (повертається при ≥10% голосів). ШІ-кандидати заповнюють вакансії.
                </p>
              </div>
              <div style={{ background: "rgba(59,130,246,0.08)", padding: "0.8rem", borderRadius: "10px", border: "1px solid rgba(59,130,246,0.3)" }}>
                <b style={{ color: "#3b82f6" }}>📢 Кампанія (24 год)</b>
                <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  Агітація, маніфести. Гравці можуть донатити у фонд кампанії кандидата.
                </p>
              </div>
              <div style={{ background: "rgba(16,185,129,0.08)", padding: "0.8rem", borderRadius: "10px", border: "1px solid rgba(16,185,129,0.3)" }}>
                <b style={{ color: "#10b981" }}>🗳️ 1-й Тур (24 год)</b>
                <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  Голосування. Якщо кандидат &gt; 50% — перемога. Інакше — 2-й тур між двома лідерами. Явка ≥ 30%.
                </p>
              </div>
              <div style={{ background: "rgba(245,158,11,0.08)", padding: "0.8rem", borderRadius: "10px", border: "1px solid rgba(245,158,11,0.3)" }}>
                <b style={{ color: "#f59e0b" }}>🔄 2-й Тур (12 год)</b>
                <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  Тільки 2 фіналісти. Голоси скидаються. Хто набрав більше — Президент!
                </p>
              </div>
            </div>

            <h4 style={{ marginTop: "1.5rem" }}>👔 2. Реальна Влада Президента-Гравця:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Президент-гравець отримує ексклюзивний доступ до: <b>видання Декретів</b> (макс 3 одночасно), <b>управління бюджетом</b>, <b>встановлення податків</b> (0.5–12%), <b>призначення Міністрів</b> з реальних гравців, <b>будівництва/закриття споруд</b>, <b>ВЕТО на закони Парламенту</b> та <b>оголошення Надзвичайного Стану</b>. Обмеження по термінах: максимум <b>2 каденції поспіль</b>.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>📜 3. Декрети з Реальними Ефектами:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Кожен декрет має <b>механічний ефект</b>: зміна податків, +15% видобуток, +25% оборона гарнізонів, субсидії на їжу (−50% вартості), торгова субсидія, прискорення будівництва, мінімальна зарплата. Декрети діють 12–48 годин і можуть бути <b>ветовані Парламентом</b> (≥60% мандатів ПРОТИ).
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>🏛️ 4. Парламент (Верховна Рада Черв'яків):</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Лідери коаліцій автоматично отримують <b>мандати</b> пропорційно до розміру коаліції (1–4 мандати). Парламент може: <b>подавати законопроєкти</b>, <b>ветувати Декрети</b> Президента, <b>ініціювати Імпічмент</b>, <b>контролювати бюджет</b>. Спікер Ради — лідер найбільшої коаліції.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>⚖️ 5. Імпічмент (Реалістичний Процес):</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Підстави: рейтинг &lt; 25% (&gt;12 год), банкрутство казни (&lt;1,000 Dirt), неактивність &gt;24 год, ≥50% мандатів Ради. Після ініціювання — <b>36 годин</b> на голосування усіх активних гравців. Поріг: <b>≥ 40% активних</b> (логін ≤ 7 днів). Усунутий президент не може балотуватися 2 цикли.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>📣 6. Народні Петиції:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Будь-який гравець може створити петицію за <b>500 Dirt</b>. Потрібно ≥ 30% підписів активних гравців за 48 годин. Доставлена петиція зобов'язує Президента відповісти протягом <b>12 годин</b> (інакше −5% рейтингу). Типи: зниження податків, будівництво, імпічмент, НС, довільна.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>📊 7. Математичний Рейтинг Довіри:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Рейтинг обчислюється за формулою: <b>Base(50%) ± Економіка(±15%) ± Податковий тягар(0..−10%) ± Інфраструктура(±10%) ± Зворотній зв'язок(±15%) + Стабільність(0..5%)</b>. Діапазон: [5%, 95%]. Зміна за тік: ±3% максимум.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>🤖 8. ШІ-Президент (Автопілот):</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Якщо президент — ШІ-кандидат або гравець неактивний &gt; 6 годин, система переходить у <b>режим автопілоту</b>: автоматичний розподіл бюджету за доктриною, антикризове регулювання податків, будівництво інфраструктури. При неактивності &gt; 24 год — <b>автоматичний імпічмент</b>. ШІ-кандидати мають 7 доктрин: Технократ, Яструб, Популіст, Зелений Еколог, Лібертаріанець, Протекціоніст, Анархо-Капіталіст.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>📚 9. Архів Виборів:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Усі минулі вибори зберігаються в архіві з інформацією: переможець, доктрина, кількість голосів, явка, чи був другий тур, список кандидатів. Доступно на сторінці <b>/government</b> у вкладці «Історія».
            </p>
          </div>
        )}

        {/* === ПАТЧ 6: ВЕЛИКА ЕКОНОМІКА, ДИНАМІЧНІ ЦІНИ ТА БЮДЖЕТНА ВІДПОВІДАЛЬНІСТЬ === */}
        {activeTab === "patch6" && (
          <div className="glass-panel" style={{ padding: "1.8rem", borderLeft: "4px solid #10b981" }}>
            <h3 style={{ color: "#10b981", margin: "0 0 1rem" }}>🏛️ Патч 6: Велика Економіка, Динамічні Ціни та Фінансова Модель</h3>
            <p style={{ lineHeight: "1.6", color: "var(--text-main)" }}>
              У **Патчі 6.0** макроекономіка гри отримала повну математичну динаміку товарних цін, закордонні орендні зобов'язання та розширений захист від безробіття.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>📈 1. Математична Динамічна Крива Цін (Dynamic Pricing Engine):</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Ціни на всі 4 ресурси (Біо-харчування, Драгоцінності, Інструменти, Медзасоби) більше не є статичними. Вони обчислюються щохвилини за математичною формулою з урахуванням <b>Коефіцієнта Дефіциту Запасів</b>, <b>Співвідношення Попиту до Пропозиції (Flow Elasticity)</b> та <b>Макроекономічної Інфляції</b>.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>💸 2. Закордонна Оренда Приміщень Споруд:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Кожна державна споруда (Біо-ферма, Копальня, Майстерня, Медцентр) вимагає <b>50 Dirt / хв</b> закордонної оренди приміщення. Оренда списується з **Головної Казни Країни** і є постійним зовнішнім відтоком капіталу.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>📜 3. Антикризове Регулювання Податків та Невдоволення Громадян:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Якщо податки не покривають закордонну оренду споруд чи Казна падає нижче 15,000 Dirt, ШІ-Президент <b>автоматично видає Указ і підвищує податки</b> до повного перекриття дефіциту. Проте при високих податках (&gt;3.0%) **Народний Рейтинг Довіри знижується** (-2% за кожен +1% податку), створюючи ризик імпічменту!
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>👷 4. Захист від Безробіття & Будівництво Інфраструктури:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              ШІ-Президент аналізує заповненість робочих місць (&ge;80%) та кількість непрацевлаштованих черв'яків (&ge;3). За наявності безпечного резерву в Казні (&ge;35,000 Dirt) Президент інвестує 25,000 Dirt у побудову нових об'єктів для створення вакансій.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>🛒 5. Оновлення Маркетплейсу Черв'яків:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Маркетплейс відтепер поповнюється партіями по <b>10 черв'яків за раз</b> (з підтримкою мінімального асортименту у 20 черв'яків), забезпечуючи багатий вибір для купівлі робітників та бійців.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>🏦 6. Операційне Утримання Банків (100 Dirt / день) & Подушка Ліквідності:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Усі комерційні банки (ігрові та створені гравцями) вимагають <b>100 Dirt / день (хвилину)</b> на операційне утримання. Ці кошти списуються <b>ВИКЛЮЧНО з власних ліквідних резервів банку (reserve)</b>. Якщо резерви банку виснажуються, він оголошується банкрутом!
            </p>
          </div>
        )}

        {/* === ПАТЧ 5: РЕАЛЬНИЙ ЦЕНТРАЛЬНИЙ БАНК ТА ЗВР === */}
        {activeTab === "cb5" && (
          <div className="glass-panel" style={{ padding: "1.8rem", borderLeft: "4px solid #0070ff" }}>
            <h3 style={{ color: "#0070ff", margin: "0 0 1rem" }}>💱 Монетарний Інститут ЦБ, Валютні Інтервенції та ЗВР (Патч 5)</h3>
            <p style={{ lineHeight: "1.6", color: "var(--text-main)" }}>
              У **Патчі 5.0** Центральний Банк працює як **100% реальний незалежний монетарний інститут** (за зразком ФРС, ЄЦБ та НБУ).
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>💱 1. Валютні Інтервенції на FOREX:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              При стрибках курсу USD (&gt;42 Dirt/$) або EUR (&gt;44 Dirt/€) ЦБ виходить на ринок і **автоматично продає іноземну валюту зі своїх Золотовалютних Резервів (ЗВР)**, гасячи девальвацію Dirt. Резерви ЦБ поповнюються з нуля за рахунок міжнародних мит та валютних угод гравців.
            </p>

            <h4 style={{ marginTop: "1.2rem" }}>📈 2. Правило Тейлора для Облікової Ставки:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Облікова ставка ЦБ обчислюється за економічною формулою: <b>KeyRate = Base (5.0%) + 1.5 * (Inflation - TargetInflation 2.0%)</b>. При зростанні інфляції ставка автоматично підвищується для зв'язування грошової маси.
            </p>

            <h4 style={{ marginTop: "1.2rem" }}>📊 3. Грошові Агрегати M0, M1, M2:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              ЦБ веде облік монетарної бази: <b>M0</b> (готівка гравців + Державна Казна), <b>M1</b> (депозити у банках), <b>M2</b> (державні облігації).
            </p>
          </div>
        )}

        {/* === ПАТЧ 4: АВТОНОМНИЙ ШІ-ПРЕЗИДЕНТ ТА ДЕРЖАВНИЙ БЮДЖЕТ === */}
        {activeTab === "gov4" && (
          <div className="glass-panel" style={{ padding: "1.8rem", borderLeft: "4px solid #a000ff" }}>
            <h3 style={{ color: "#a000ff", margin: "0 0 1rem" }}>🏛️ Автономний ШІ-Президент, Бюджет та Народний Контроль (Патч 4)</h3>
            <p style={{ lineHeight: "1.6", color: "var(--text-main)" }}>
              Президент у грі — це **100% Автономний ШІ (AI)**, який має власний стиль та ідеологію (Технократ, Яструб, Популіст, Лібертаріанець тощо).
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>💰 1. Державний Бюджет & Податки:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              З кожного видобутку Dirt (наприклад 2%), P2P-угоди (1.5%) та FOREX-обміну (3%) податки автоматично надходять у **Головну Казну Країни**. ШІ-Президент самостійно розподіляє кошти між Обороною, Майнінгом, Соціальним Фондом та Резервами.
            </p>

            <h4 style={{ marginTop: "1.2rem" }}>⭐ 2. Народна Оцінка Дій 👍 / 👎 & Імпічмент:</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Громадяни оцінюють кожне рішення ШІ кнопками <b>👍 Схвалюю</b> або <b>👎 Засуджую</b>. Якщо рейтинг падає нижче 35%, громадяни можуть ініціювати достроковий **Імпічмент** більшістю голосів!
            </p>
          </div>
        )}

        {/* === 0. ВІЙСЬКОВА АКАДЕМІЯ ТА ВІЙНИ (ПАТЧ 2.0) === */}
        {activeTab === "military" && (
          <div className="glass-panel" style={{ padding: "1.8rem", borderLeft: "4px solid #ff0055" }}>
            <h3 style={{ color: "#ff0055", margin: "0 0 1rem" }}>🪖 Військова Академія, Спеціалізації та Війни за Сектори</h3>
            <p style={{ lineHeight: "1.6", color: "var(--text-main)" }}>
              У **Патчі 2.0** запроваджено військово-тактичну систему контролю секторів світу. Гравці можуть навчати черв'яків у **Військовій Академії (/academy)** та формувати штурмові загони для битв за території на **Карті (/map)**.
            </p>

            <h4 style={{ marginTop: "1.5rem" }}>🎖️ 1. Спеціалізації та Курси Навчання:</h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1rem", marginTop: "0.8rem" }}>
              <div style={{ background: "rgba(255,0,85,0.08)", padding: "1rem", borderRadius: "12px", border: "1px solid rgba(255,0,85,0.3)" }}>
                <b style={{ color: "#ff0055" }}>⚔️ Штурмовик (Attacker)</b> — Вартість: 2,000 Dirt
                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Приріст: <b>+35 Атака (ATK)</b> | +10 Захист | +15 Швидкість. Головна ударна сила для пробиття ворожих укріплень.
                </p>
              </div>

              <div style={{ background: "rgba(0,112,255,0.08)", padding: "1rem", borderRadius: "12px", border: "1px solid rgba(0,112,255,0.3)" }}>
                <b style={{ color: "#0070ff" }}>🛡️ Бункерник (Defender)</b> — Вартість: 2,000 Dirt
                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Приріст: +10 Атака | <b>+40 Захист (DEF)</b> | +10 Швидкість. Забезпечує оборону секторів своєї коаліції.
                </p>
              </div>

              <div style={{ background: "rgba(0,255,170,0.08)", padding: "1rem", borderRadius: "12px", border: "1px solid rgba(0,255,170,0.3)" }}>
                <b style={{ color: "#00ffaa" }}>⚡ Розвідник (Scout)</b> — Вартість: 2,500 Dirt
                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Приріст: +20 Атака | +20 Захист | <b>+35 Швидкість (SPD)</b>. Мобільний боєць тилу.
                </p>
              </div>
            </div>

            <h4 style={{ marginTop: "1.5rem" }}>⚔️ 2. Формула Битви за Сектори:</h4>
            <div style={{ background: "rgba(0,0,0,0.04)", padding: "1rem", borderRadius: "12px", margin: "0.8rem 0", fontSize: "0.88rem" }}>
              <code>Сила Атаки Загону = Сума(ATK черв'яка + Speed × 0.5 + Level × 5)</code><br />
              <code>Захист Сектора = Укріплення Сектора (Fortification DEF) + Сума(DEF дислокованих черв'яків)</code>
            </div>

            <h4 style={{ marginTop: "1.5rem" }}>🏆 3. Нагороди та Трофеї Переможця:</h4>
            <ul style={{ paddingLeft: "1.2rem", lineHeight: "1.8", fontSize: "0.9rem" }}>
              <li><b>Контроль Території:</b> Сектор переходить під прапор вашої коаліції.</li>
              <li><b>Генеральська Премія:</b> Боєць, який очолив переможну атаку, отримує <b>+1,000 Dirt</b> особисто на свій баланс.</li>
              <li><b>Бонуси Коаліції:</b> Утримання секторів дає пасивні прибутки в Казну (`+300 Dirt/хв`) або надбавку до виробітку Dirt для всіх членів коаліції (`+25% Mining Boost`).</li>
            </ul>
          </div>
        )}

        {/* === 1. ЧАСОВИЙ ЦИКЛ === */}
        {activeTab === "overview" && (
          <div className="glass-panel" style={{ padding: "1.8rem" }}>
            <h3 style={{ color: "var(--primary)", margin: "0 0 1rem" }}>⏱️ Ігровий Часовий Цикл (1 хвилина = 1 день)</h3>
            <p style={{ lineHeight: "1.6", color: "var(--text-main)" }}>
              Економіка гри функціонує в режимі реального часу. Кожна <b>1 реальна хвилина</b> прирівнюється до <b>1 черв'ячного дня</b>.
              Щохвилини у фоновому режимі спрацьовує системний воркер (Tick), який виконує такі операції:
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem", marginTop: "1.2rem" }}>
              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--border)" }}>
                <b style={{ color: "var(--primary)" }}>⚡ Кожен тік (хвилину):</b>
                <ul style={{ paddingLeft: "1.2rem", marginTop: "6px", fontSize: "0.85rem", lineHeight: "1.6" }}>
                  <li>Нарахування виробітку Dirt за майнінг черв'яків.</li>
                  <li>Додавання **+5 XP** кожному працюючому черв'яку.</li>
                  <li>Оновлення курсів USD/EUR та інфляції EMA (70/30).</li>
                  <li>Реакція ЦБ: зміна Ключової Ставки, емісія QE чи інтервенція QT.</li>
                  <li>Стягнення Luxury Tax (1.5% з балансів &gt; 50k Dirt).</li>
                  <li>Видобуток Dirt черв'яками з Резерву ЦБ у Bailout Fund.</li>
                </ul>
              </div>

              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--border)" }}>
                <b style={{ color: "var(--secondary)" }}>🕒 Періодичні події:</b>
                <ul style={{ paddingLeft: "1.2rem", marginTop: "6px", fontSize: "0.85rem", lineHeight: "1.6" }}>
                  <li><b>Кожні 3 тіки (3 хв):</b> автоматична генерація статей у всіх видавництвах.</li>
                  <li><b>30 хвилин:</b> очищення застарілих системних лотів на маркеті.</li>
                  <li><b>5 хвилин:</b> термін погашення кредитів (прострочення = конфіскація черв'яка або бан).</li>
                  <li><b>15 хвилин:</b> виплати за Антиінфляційними Облігаціями ЦБ (+12%).</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* === 2. ГРОШОВА МАСА M2 === */}
        {activeTab === "money" && (
          <div className="glass-panel" style={{ padding: "1.8rem" }}>
            <h3 style={{ color: "var(--primary)", margin: "0 0 1rem" }}>💰 Грошова Маса (M2) та Емісія Валюти Dirt</h3>
            <p style={{ lineHeight: "1.6" }}>
              Загальна грошова маса в обігу (показник **M2**) обчислюється як сума всіх ліквідних коштів у грі:
            </p>
            <div style={{ background: "rgba(0,112,255,0.08)", padding: "1rem", borderRadius: "10px", margin: "1rem 0", fontWeight: "bold", textAlign: "center" }}>
              M2 = Баланси Гравців + Резерви Комерційних Банків + Казни Коаліцій
            </div>

            <h4 style={{ marginTop: "1.5rem" }}>Джерела надходження Dirt в економіку:</h4>
            <ol style={{ paddingLeft: "1.2rem", lineHeight: "1.8", fontSize: "0.9rem" }}>
              <li><b>Майнінг Черв'яків Гравців:</b> Прибуток = `(hashRate + equipmentBonus) × amortFactor`. При зростанні курсу USD виробіток м'яко амортизується для запобігання гіперінфляції.</li>
              <li><b>Видобуток Стратегічного Резерву ЦБ:</b> Черв'яки, що знаходяться у резерві ЦБ, щохвилини видобувають Dirt безпосередньо у **Bailout Fund**, забезпечуючи ліквідність держави.</li>
              <li><b>Програма QE (Кількісне Пом'якшення):</b> При дефляції (інфляція &lt; -1.0%) ЦБ друкує нові Dirt (до 0.5% M2) та розподіляє їх серед активних гравців.</li>
              <li><b>Бонус Коаліцій:</b> Учасники коаліцій отримують **+5%** надбавку до виробітку.</li>
            </ol>
          </div>
        )}

        {/* === 3. ЦЕНТРАЛЬНИЙ БАНК ТА МОНЕТАРНА ПОЛІТИКА === */}
        {activeTab === "centralbank" && (
          <div className="glass-panel" style={{ padding: "1.8rem" }}>
            <h3 style={{ color: "var(--primary)", margin: "0 0 1rem" }}>🏛️ Монетарна Політика Центрального Банку</h3>
            <p style={{ lineHeight: "1.6" }}>
              Центральний Банк діє як автоматичний макроекономічний регулятор, використовуючи 5 основних інструментів:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem", marginTop: "1rem" }}>
              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1.2rem", borderRadius: "12px", borderLeft: "4px solid #ffb000" }}>
                <h4 style={{ margin: "0 0 6px" }}>1. Облікова (Ключова) Ставка ЦБ</h4>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
                  При інфляції &gt; 3% ЦБ підвищує ставку (до 25%). Кредити дорожчають, зменшуючи пропозицію грошей та стримуючи ціни.
                  При дефляції &lt; -1% ставка знижується для стимулювання позик.
                </p>
              </div>

              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1.2rem", borderRadius: "12px", borderLeft: "4px solid #00ffaa" }}>
                <h4 style={{ margin: "0 0 6px" }}>2. Подушка Ліквідності ЦБ & Антикризовий Резерв (Bailout)</h4>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
                  ЦБ накопичує Подушку Ліквідності у Bailout Fund не менше <b>100,000 Dirt</b>.
                  Під час фінансових криз ЦБ використовує ці кошти для порятунку комерційних банків від банкрутства та стабілізації валютного курсу Dirt.
                </p>
              </div>

              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1.2rem", borderRadius: "12px", borderLeft: "4px solid #0070ff" }}>
                <h4 style={{ margin: "0 0 6px" }}>3. Програма QE (Кількісне Пом'якшення / Друк Грошей)</h4>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
                  Запускається лише при падінні інфляції нижче -1.0%. ЦБ випускає нові Dirt та розподіляє їх пропорційно балансам гравців.
                </p>
              </div>

              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1.2rem", borderRadius: "12px", borderLeft: "4px solid #a000ff" }}>
                <h4 style={{ margin: "0 0 6px" }}>4. Антиінфляційні Облігації ЦБ ("Облігації Ґрунту")</h4>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
                  Гравці заморожують Dirt на <b>15 хвилин</b> під <b>+12% прибутку</b>. Виплати (основна сума + 12%) здійснюються строго з ліквідного Bailout Fund ЦБ.
                </p>
              </div>

              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1.2rem", borderRadius: "12px", borderLeft: "4px solid #ff0055" }}>
                <h4 style={{ margin: "0 0 6px" }}>5. Податок на Розкіш (Luxury Wealth Tax)</h4>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
                  З балансів понад 50,000 Dirt щохвилини автоматично стягується **1.5% надлишку** у Bailout Fund ЦБ, запобігаючи надмірній концентрації капіталу.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* === 4. ІНФЛЯЦІЯ ТА ДЕНОМІНАЦІЯ === */}
        {activeTab === "inflation" && (
          <div className="glass-panel" style={{ padding: "1.8rem" }}>
            <h3 style={{ color: "var(--primary)", margin: "0 0 1rem" }}>📈 Інфляційні Механізми та Деномінація Валюти</h3>
            <p style={{ lineHeight: "1.6" }}>
              Курси USD та EUR змінюються щохвилини під впливом сумарного виробітку черв'яків, обсягу емісії та ринкового попиту:
            </p>
            <div style={{ background: "rgba(0,0,0,0.04)", padding: "1rem", borderRadius: "10px", margin: "1rem 0", fontSize: "0.85rem" }}>
              <code>rawInflation = ((currentUSD - prevUSD) / prevUSD) × 100</code><br />
              <code>smoothedInflation = prevInflation × 0.7 + rawInflation × 0.3 (EMA)</code>
            </div>

            <h4 style={{ marginTop: "1.5rem" }}>💥 Деномінація при Гіперінфляції (USD &gt; 150.0):</h4>
            <p style={{ lineHeight: "1.6", color: "var(--text-muted)", fontSize: "0.9rem" }}>
              Якщо через надмірну емісію курс USD перевищує 150.0 Dirt, ЦБ оголошує надзвичайний стан та проводить **деномінацію**:
            </p>
            <ul style={{ paddingLeft: "1.2rem", lineHeight: "1.8", fontSize: "0.9rem" }}>
              <li>Усі баланси гравців та банків діляться на 10.</li>
              <li>Курси скидаються до базових: 1 USD = 40 Dirt, 1 EUR = 42.5 Dirt.</li>
              <li>Випускається нова версія валюти (наприклад: <code>Dirt v2.0</code>, <code>Dirt v3.0</code>).</li>
            </ul>
          </div>
        )}

        {/* === 5. КОМЕРЦІЙНІ БАНКИ ТА RRR === */}
        {activeTab === "banks" && (
          <div className="glass-panel" style={{ padding: "1.8rem" }}>
            <h3 style={{ color: "var(--primary)", margin: "0 0 1rem" }}>🏦 Комерційні Банки & Норматив Резервування (RRR)</h3>
            <p style={{ lineHeight: "1.6" }}>
              Будь-який гравець із балансом понад 50,000 Dirt може заснувати власну банківську установу та видавати кредити під відсоток.
            </p>

            <h4 style={{ marginTop: "1.2rem" }}>Норматив Обов'язкових Резервів (RRR - 25%):</h4>
            <p style={{ lineHeight: "1.6", fontSize: "0.9rem" }}>
              Кожен банк зобов'язаний утримувати у своєму резерві не менше **25% від загальної суми виданих кредитів**.
            </p>

            <div style={{ background: "rgba(255,0,85,0.08)", border: "1px solid var(--rarity-boss)", padding: "1rem", borderRadius: "10px", marginTop: "1rem" }}>
              <b style={{ color: "var(--rarity-boss)" }}>🏚️ Умова Банкрутства Банку:</b>
              <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Якщо резерви банку падають нижче **1,000 Dirt**, Центральний Банк автоматично відкликає ліцензію банку, оголошує його банкрутом та публікує новину в офіційній пресі.
              </p>
            </div>
          </div>
        )}

        {/* === 6. КОАЛІЦІЇ === */}
        {activeTab === "coalitions" && (
          <div className="glass-panel" style={{ padding: "1.8rem" }}>
            <h3 style={{ color: "var(--primary)", margin: "0 0 1rem" }}>🛡️ Коаліції, Лідери та Запити на Вступ</h3>
            <p style={{ lineHeight: "1.6" }}>
              Коаліції об'єднують гравців для досягнення максимального виробітку Dirt та ведення спільної економічної політики.
            </p>

            <ul style={{ paddingLeft: "1.2rem", lineHeight: "1.8", fontSize: "0.9rem" }}>
              <li><b>Лідерство:</b> Засновник коаліції стає її лідером (👑). Лише лідер приймає або відхиляє запити на вступ та може виключати учасників.</li>
              <li><b>Приватні Запити:</b> Вступ відбувається строго через подання запиту (`CoalitionRequest`), який схвалює лідер.</li>
              <li><b>Приватний Чат:</b> Чат коаліції захищений та доступний строго членам даної коаліції.</li>
              <li><b>Пільги:</b> Усі члени коаліції отримують **+5% надбавку** до виробітку черв'яків.</li>
            </ul>
          </div>
        )}

        {/* === 7. ПРЕСА ТА СКАРГИ === */}
        {activeTab === "press" && (
          <div className="glass-panel" style={{ padding: "1.8rem" }}>
            <h3 style={{ color: "var(--primary)", margin: "0 0 1rem" }}>📰 Преса, Регулювання та Подання Скарг</h3>
            <p style={{ lineHeight: "1.6" }}>
              У грі працюють офіційні урядові випуски та приватні газетні видавництва гравців (вартість ліцензії — 10,000 Dirt).
            </p>

            <h4 style={{ marginTop: "1.2rem" }}>Правила Регулятора Преси:</h4>
            <ol style={{ paddingLeft: "1.2rem", lineHeight: "1.8", fontSize: "0.9rem" }}>
              <li><b>Дедуплікація скарг:</b> 1 гравець має право подати лише 1 скаргу на кожну конкретну статтю.</li>
              <li><b>Вилучення статті:</b> Після 3 скарг від різних людей конкретна стаття вилучається з випуску (`isDeleted: true`).</li>
              <li><b>Закриття видавництва:</b> Приватна газета закривається регулятором лише при отриманні **5 унікальних скарг від різних людей** на її статті. Штраф розблокування: **15,000 Dirt** у Bailout Fund.</li>
              <li><b>Офіційні газети:</b> Офіційні газети недоторканні від закриття (але 5% їх статей можуть містити приховані похибки для аналізу гравцями).</li>
            </ol>
          </div>
        )}

        {/* === 8. ПОРАДИ ТА СТРАТЕГІЇ === */}
        {activeTab === "tips" && (
          <div className="glass-panel" style={{ padding: "1.8rem" }}>
            <h3 style={{ color: "var(--primary)", margin: "0 0 1rem" }}>💡 Стратегії Багатства та Захисту від Інфляції</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1rem" }}>
              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1rem", borderRadius: "10px" }}>
                <b>📈 Захист від інфляції</b>
                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Купуйте Облігації ЦБ (+12% за 15 хв) або вкладайте ліквідні Dirt у прокачку рівнів черв'яків (+10% permanent).
                </p>
              </div>

              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1rem", borderRadius: "10px" }}>
                <b>🔄 Торгівля на P2P</b>
                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Обговорюйте угоди в приватному чаті трейду. Після завершення обміну чат зберігається для аудиту.
                </p>
              </div>

              <div style={{ background: "rgba(0,0,0,0.03)", padding: "1rem", borderRadius: "10px" }}>
                <b>⚖️ Контроль Боргів</b>
                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Завжди гасіть кредити до закінчення 5 хвилин. Невиплата призведе до конфіскації черв'яка ЦБ!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Кнопка переходу до Агентства */}
        <div style={{ textAlign: "center", marginTop: "2rem" }}>
          <Link href="/agency" className="btn">
            🛡️ Перейти в Агентство Оцінки Ризиків
          </Link>
        </div>

      </div>
    </div>
  );
}
