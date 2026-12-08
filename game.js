'use strict';

// 可調整的冒險數值。每關固定四題，擊倒怪物後的剩餘題目仍可賺金幣。
const rules = {
  maxHp: 100, rounds: 4, damage: 30, coinsPerHit: 12,
  potion: { price: 16, heal: 40 },
  crystal: { price: 24, bonus: 10 },
  charm: { price: 30, reviveHp: 50 }
};
const monsters = [
  { name: '野狼', file: 'wolf', place: '晨霧森林', hp: 60, damage: 16 },
  { name: '毒蠍', file: 'scorpion', place: '琥珀沙丘', hp: 75, damage: 20 },
  { name: '惡鬼', file: 'ghost', place: '月影古墟', hp: 85, damage: 24 },
  { name: '巨龍', file: 'dragon', place: '翡翠火山', hp: 100, damage: 28 },
  { name: '魔王', file: 'king', place: '星火魔殿', hp: 115, damage: 32 }
];
const screen = document.querySelector('#screen');
const trail = document.querySelector('#trail');
const total = monsters.length * rules.rounds;
const letters = ['A', 'B', 'C', 'D'];
let run;

function shuffle(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function focusHeading() {
  screen.querySelector('h2')?.focus();
}

function drawTrail(active = -1, cleared = 0) {
  trail.innerHTML = monsters.map((monster, index) => `
    <span class="${index < cleared ? 'cleared' : ''}"
      ${index === active ? 'aria-current="step"' : ''}>${index + 1} · ${monster.name}</span>
  `).join('');
}

function showIntro() {
  drawTrail();
  screen.innerHTML = `
    <section class="intro scene" style="--scene: url('assets/backgrounds/wolf.png')">
      <div class="intro-copy">
        <h2 tabindex="-1" class="title-sign">勇者試煉</h2>
        <p>以字為劍，踏上五關征途。</p>
        <p>每關四道國語題。答對揮劍、收下金幣，過關後可在商店補給。</p>
        <button class="primary" id="start">開始試煉</button>
      </div>
      <img class="intro-hero sprite" src="assets/characters/hero.png" alt="披著青色披風的劍士">
    </section>`;
  screen.querySelector('#start').addEventListener('click', start);
}

function start() {
  run = {
    questions: shuffle(QUESTION_BANK).slice(0, total),
    stage: 0, turn: 0, index: 0, correct: 0, cleared: 0,
    hp: rules.maxHp, gold: 0, attack: rules.damage, charm: 0,
    monsterHp: monsters[0].hp
  };
  showBattle();
}

function meter(name, value, max, tone) {
  return `<div class="meter ${tone}"><div><strong>${name}</strong>
    <span data-hp>${value} / ${max} HP</span></div>
    <progress aria-label="${name}生命值" max="${max}" value="${value}"></progress></div>`;
}

function showBattle() {
  const monster = monsters[run.stage];
  const [prompt, ...answers] = run.questions[run.index];
  const options = shuffle(answers.map((text, index) => ({ text, correct: index === 0 })));
  drawTrail(run.stage, run.cleared);
  screen.innerHTML = `
    <section class="scene battle" style="--scene: url('assets/backgrounds/${monster.file}.png')">
      <header class="scene-header"><div><small>第 ${run.stage + 1} 關</small><h2 tabindex="-1">${monster.place}</h2></div>
        <span class="gold" id="gold">${run.gold} 金幣</span></header>
      <div class="combatants">
        <div>${meter('劍士', run.hp, rules.maxHp, 'hero')}
          <img class="sprite" src="assets/characters/hero.png" alt="劍士"></div>
        <div class="${run.monsterHp ? '' : 'fallen'}">${meter(monster.name, run.monsterHp, monster.hp, 'enemy')}
          <img class="sprite" src="assets/characters/${monster.file}.png" alt="${monster.name}"></div>
      </div>
    </section>
    <section class="panel question" aria-labelledby="prompt">
      <div class="question-meta"><span>第 ${run.index + 1} / ${total} 題</span>
        <span>攻擊 ${run.attack} · 復活符 <b id="charms">${run.charm}</b></span></div>
      <h3 id="prompt"></h3>
      <div class="answers"></div>
      <p class="feedback" role="status" aria-atomic="true" hidden></p>
      <button class="primary next" hidden></button>
    </section>`;
  const heading = screen.querySelector('#prompt');
  heading.textContent = prompt;
  heading.tabIndex = -1;
  const choices = screen.querySelector('.answers');
  options.forEach((option, index) => {
    const button = document.createElement('button');
    const letter = document.createElement('span');
    letter.className = 'letter';
    letter.textContent = letters[index];
    button.append(letter, document.createTextNode(option.text));
    button.addEventListener('click', () => answer(option, options, index, answers[0], monster));
    choices.append(button);
  });
  heading.focus();
}

function updateMeter(tone, hp, max) {
  const meterBox = screen.querySelector('.' + tone);
  meterBox.querySelector('[data-hp]').textContent = `${hp} / ${max} HP`;
  meterBox.querySelector('progress').value = hp;
}

function answer(option, options, selected, solution, monster) {
  const buttons = screen.querySelectorAll('.answers button');
  if (buttons[selected].disabled) return;
  buttons.forEach((button, index) => {
    button.disabled = true;
    button.classList.toggle('right', options[index].correct);
    button.classList.toggle('wrong', index === selected && !option.correct);
  });

  let message;
  if (option.correct) {
    run.correct++;
    run.gold += rules.coinsPerHit;
    const damage = Math.min(run.monsterHp, run.attack);
    run.monsterHp -= damage;
    if (damage) screen.querySelector('.combatants > div:last-child').classList.add('hit');
    message = damage
      ? `答對了！造成 ${damage} 點傷害，獲得 ${rules.coinsPerHit} 金幣。`
      : `答對了！${monster.name}已倒下，獲得 ${rules.coinsPerHit} 金幣。`;
  } else {
    const damage = Math.min(run.hp, monster.damage);
    run.hp -= damage;
    screen.querySelector('.combatants > div:first-child').classList.add('hit');
    message = `答錯了，失去 ${damage} HP。正解是「${solution}」。`;
    if (!run.hp && run.charm) {
      run.charm--;
      run.hp = rules.charm.reviveHp;
      message += ` 復活符生效，恢復 ${run.hp} HP！`;
    }
  }

  run.index++;
  run.turn++;
  updateMeter('hero', run.hp, rules.maxHp);
  updateMeter('enemy', run.monsterHp, monster.hp);
  screen.querySelector('.combatants > div:last-child').classList.toggle('fallen', !run.monsterHp);
  screen.querySelector('#gold').textContent = `${run.gold} 金幣`;
  screen.querySelector('#charms').textContent = run.charm;

  const feedback = screen.querySelector('.feedback');
  feedback.hidden = false;
  feedback.textContent = message;
  feedback.classList.add(option.correct ? 'success' : 'error');

  const next = screen.querySelector('.next');
  next.hidden = false;
  if (!run.hp || (run.turn === rules.rounds && run.monsterHp > 0)) {
    next.textContent = '查看成績';
    next.onclick = () => showResults(false, run.hp ? '四題已答完，怪物仍有生命值。' : '劍士的生命值已耗盡。');
  } else if (run.turn === rules.rounds) {
    next.textContent = '前往商店';
    next.onclick = () => {
      run.cleared++;
      if (run.cleared === monsters.length && window.parent !== window) {
        window.parent.postMessage({ action: 'win', level: 'rpg' }, '*');
      }
      showShop();
    };
  } else {
    next.textContent = '下一題';
    next.onclick = showBattle;
  }
  next.focus();
}

const items = [
  {
    file: 'potion', name: '回血藥水', price: rules.potion.price,
    detail: `立刻恢復 ${rules.potion.heal} HP`,
    unavailable: () => run.hp === rules.maxHp ? '生命值已滿' : '',
    buy: () => { run.hp = Math.min(rules.maxHp, run.hp + rules.potion.heal); }
  },
  {
    file: 'crystal', name: '攻擊水晶', price: rules.crystal.price,
    detail: `本次冒險攻擊 +${rules.crystal.bonus}`,
    buy: () => { run.attack += rules.crystal.bonus; }
  },
  {
    file: 'charm', name: '復活符', price: rules.charm.price,
    detail: `倒下時自動消耗一張，恢復 ${rules.charm.reviveHp} HP`,
    unavailable: () => run.charm ? '已持有一張' : '',
    buy: () => { run.charm++; }
  }
];

function showShop(receipt = '') {
  drawTrail(-1, run.cleared);
  screen.innerHTML = `
    <section class="scene shop-banner" style="--scene: url('assets/backgrounds/shop.png')">
      <div><small>${monsters[run.stage].name} · 已擊敗</small><h2 tabindex="-1">旅人商店</h2></div>
      <span class="gold">${run.gold} 金幣</span>
    </section>
    <section class="panel shop">
      <p class="shop-stats">生命 ${run.hp} / ${rules.maxHp} HP　·　攻擊 ${run.attack}　·　復活符 ${run.charm}</p>
      <div class="items">${items.map(item => `
        <article>
          <img class="sprite" src="assets/items/${item.file}.png" alt="">
          <h3>${item.name}</h3><p>${item.detail}</p>
          <button data-item="${item.file}" ${run.gold < item.price || item.unavailable?.() ? 'disabled' : ''}>
            ${item.unavailable?.() || `${item.price} 金幣購買`}
          </button>
        </article>`).join('')}</div>
      <p class="receipt" role="status">${receipt}</p>
      <button class="primary" id="leave">${run.cleared === monsters.length ? '查看成績' : '前往下一關'}</button>
    </section>`;
  items.forEach(item => {
    screen.querySelector(`[data-item="${item.file}"]`).onclick = () => {
      if (run.gold < item.price || item.unavailable?.()) return;
      run.gold -= item.price;
      item.buy();
      showShop(`已購買${item.name}，花費 ${item.price} 金幣。`);
      const button = screen.querySelector(`[data-item="${item.file}"]`);
      (button.disabled ? screen.querySelector('#leave') : button).focus();
    };
  });
  screen.querySelector('#leave').onclick = () => {
    if (run.cleared === monsters.length) {
      showResults(true);
      return;
    }
    run.stage++;
    run.turn = 0;
    run.monsterHp = monsters[run.stage].hp;
    showBattle();
  };
  if (!receipt) focusHeading();
}

function showResults(won, reason = '五隻怪物都已擊敗。') {
  drawTrail(-1, run.cleared);
  const accuracy = Math.round(run.correct / run.index * 100);
  screen.innerHTML = `
    <section class="scene result" style="--scene: url('assets/backgrounds/${won ? 'king' : monsters[run.stage].file}.png')">
      <div class="panel">
        <h2 tabindex="-1">${won ? '試煉通關！' : '試煉失敗'}</h2>
        <p>${reason}</p>
        <dl>
          <div><dt>通過關卡</dt><dd>${run.cleared} / ${monsters.length}</dd></div>
          <div><dt>答對題數</dt><dd>${run.correct} / ${run.index}</dd></div>
          <div><dt>答對率</dt><dd>${accuracy}%</dd></div>
          <div><dt>剩餘金幣</dt><dd>${run.gold}</dd></div>
        </dl>
        <button class="primary" id="retry">${won ? '再闖一次' : '重新挑戰'}</button>
      </div>
    </section>`;
  screen.querySelector('#retry').onclick = start;
  focusHeading();
}

showIntro();
