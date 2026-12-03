'use strict';
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const products = [
  { id: 'arc', name: 'Арка 01', type: 'Настольная лампа', category: 'table', price: 24800, variants: {
    oxide: { name: 'Терракота', color: '#a34d30', image: 'arc-rust' },
    moss: { name: 'Мох', color: '#66694a', image: 'arc-moss' },
    chalk: { name: 'Мел', color: '#d8cbb1', image: 'arc-chalk' }
  } },
  { id: 'dune', name: 'Дюна 02', type: 'Подвесной светильник', category: 'pendant', price: 32000, variants: { olive: { name: 'Олива', image: 'pendant' } } },
  { id: 'halo', name: 'Ореол 03', type: 'Бра', category: 'wall', price: 19000, variants: { bronze: { name: 'Бронза', image: 'wall' } } }
];
const media = image => `assets/${image}.webp`;
const currency = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const rub = n => currency.format(n);
const plural = new Intl.PluralRules('ru-RU');
const countLabel = (n, forms) => `${n} ${forms[plural.select(n)]}`;
const storageKey = 'formlume-shop-v1';
const arc = products[0];
const bag = $('#bag');
const bagBody = $('#bag-body');
let storageWarning = '';
let finish = 'oxide';
let view = 'object';
let filter = 'all';
let order = null;
let lines = [];
let opener;

function findLine(id, variant) {
  const product = products.find(item => item.id === id);
  return product && Object.hasOwn(product.variants, variant) ? { product, option: product.variants[variant] } : null;
}
function showStorageWarning(error) {
  console.warn('Formlume: не удалось прочитать или сохранить данные.', error);
  storageWarning = 'Не удалось загрузить или сохранить корзину. Проверьте, разрешено ли сайту сохранять данные.';
  $('#announcer').textContent = storageWarning;
}
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (saved && typeof saved === 'object') {
    if (Object.hasOwn(arc.variants, saved.finish)) finish = saved.finish;
    if (Array.isArray(saved.lines)) lines = saved.lines.filter(line => line && findLine(line.id, line.variant) && Number.isInteger(line.qty) && line.qty > 0 && line.qty <= 99);
  }
} catch (error) { showStorageWarning(error); }
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ finish, lines })); storageWarning = ''; }
  catch (error) { showStorageWarning(error); }
}
function renderHero() {
  const variant = arc.variants[finish];
  const suffix = finish === 'oxide' ? '' : `-${finish}`;
  const frames = {
    object: [variant.image, `Настольная лампа «Арка 01», отделка «${variant.name}»`, `Арка 01 · ${variant.name}`, '01'],
    material: [`material${suffix}`, `Фактура алюминиевого купола в отделке «${variant.name}»`, `Алюминий · ${variant.name}`, '02'],
    room: [`room${suffix}`, `«Арка 01» в отделке «${variant.name}» на консоли из морёного дуба`, `В интерьере · ${variant.name}`, '03']
  };
  const [image, alt, label, index] = frames[view];
  const element = $('#hero-image');
  element.src = media(image);
  element.alt = alt;
  element.dataset.view = view;
  $('#finish-name').textContent = variant.name;
  $('#gallery-note').textContent = label;
  $('#frame-index').textContent = `${index} / 03`;
  $$('[data-view]', $('.views')).forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
}
$('#finishes').innerHTML = Object.entries(arc.variants).map(([id, variant]) => `<label class="swatch" title="${variant.name}" style="--swatch:${variant.color}"><input type="radio" name="finish" value="${id}" aria-label="${variant.name}" ${id === finish ? 'checked' : ''}><span aria-hidden="true"></span></label>`).join('');
$('#finishes').addEventListener('change', event => {
  finish = event.target.value;
  view = 'object';
  save();
  renderHero();
  renderProducts();
});
$('.views').addEventListener('click', event => {
  const button = event.target.closest('button[data-view]');
  if (button) { view = button.dataset.view; renderHero(); }
});
function renderProducts() {
  const shown = products.filter(product => filter === 'all' || product.category === filter);
  $('#product-count').textContent = countLabel(shown.length, { one: 'модель', few: 'модели', many: 'моделей', other: 'модели' });
  $('#products').innerHTML = shown.map(product => {
    const variant = product === arc ? finish : Object.keys(product.variants)[0];
    const option = product.variants[variant];
    return `<article class="card" data-product="${product.id}"><img src="${media(option.image)}" alt="${product.name} — ${option.name}" width="780" height="620" loading="lazy"><div class="card-details"><div><h3>${product.name}</h3><p>${product.type} · ${rub(product.price)}</p></div><button type="button" data-add="${product.id}" data-variant="${variant}" aria-label="В корзину: ${product.name} — ${option.name}">+</button></div></article>`;
  }).join('');
}
$('.filters').addEventListener('click', event => {
  const button = event.target.closest('button[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  $$('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  renderProducts();
});
function openBag() {
  if (bag.open) return;
  opener = document.activeElement;
  renderBag();
  bag.showModal();
}
function add(id, variant) {
  const line = lines.find(item => item.id === id && item.variant === variant);
  if (line) line.qty = Math.min(line.qty + 1, 99);
  else lines.push({ id, variant, qty: 1 });
  order = null;
  save();
  updateCount();
  openBag();
}
$('#hero-buy').addEventListener('click', () => add('arc', finish));
$('#products').addEventListener('click', event => {
  const button = event.target.closest('button[data-add]');
  if (button) add(button.dataset.add, button.dataset.variant);
});
function updateCount() { $('#bag-count').textContent = lines.reduce((sum, line) => sum + line.qty, 0); }
function renderBag() {
  const warning = storageWarning ? `<p class="demo-note" role="status">${storageWarning}</p>` : '';
  if (order) {
    bagBody.innerHTML = `<div class="bag-message"><h3>Демозаказ оформлен</h3><p>${countLabel(order.count, { one: 'товар', few: 'товара', many: 'товаров', other: 'товара' })} · ${rub(order.total)}. Оплаты и доставки не будет.</p><button class="primary" type="button" data-action="continue">Продолжить покупки <span aria-hidden="true">↗</span></button></div>${warning}`;
    return;
  }
  if (!lines.length) {
    bagBody.innerHTML = `<div class="bag-message"><h3>Корзина пуста</h3><p>Выберите светильник из каталога.</p><button class="primary" type="button" data-action="continue">Продолжить покупки <span aria-hidden="true">↗</span></button></div>${warning}`;
    return;
  }
  let total = 0;
  const items = lines.map((line, index) => {
    const { product, option } = findLine(line.id, line.variant);
    const amount = line.qty * product.price;
    total += amount;
    const name = `${product.name} — ${option.name}`;
    return `<article class="bag-line" data-line="${index}"><img src="${media(option.image)}" width="83" height="83" alt=""><div><h3>${product.name}</h3><p class="line-finish">${option.name}</p><div class="stepper"><button type="button" data-action="minus" aria-label="Уменьшить количество: ${name}" ${line.qty === 1 ? 'disabled' : ''}>−</button><span aria-live="polite">${line.qty}</span><button type="button" data-action="plus" aria-label="Увеличить количество: ${name}" ${line.qty === 99 ? 'disabled' : ''}>+</button></div></div><div class="line-end"><strong>${rub(amount)}</strong><button class="remove" type="button" data-action="remove" aria-label="Удалить: ${name}">Удалить</button></div></article>`;
  });
  bagBody.innerHTML = `${items.join('')}<div class="total"><span>Итого</span><strong>${rub(total)}</strong></div><button class="primary" type="button" data-action="order">Оформить демозаказ <span aria-hidden="true">↗</span></button><p class="demo-note">Демонстрационный магазин. Оплата и личные данные не нужны.</p>${warning}`;
}
$('.bag-open').addEventListener('click', openBag);
$('.close', bag).addEventListener('click', () => bag.close());
bag.addEventListener('click', event => {
  if (event.target !== bag) return;
  const rect = bag.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) bag.close();
});
bag.addEventListener('close', () => { order = null; if (opener?.isConnected) opener.focus(); });
bagBody.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action } = button.dataset;
  if (action === 'continue') { bag.close(); return; }
  if (action === 'order') {
    order = lines.reduce((result, line) => ({ count: result.count + line.qty, total: result.total + findLine(line.id, line.variant).product.price * line.qty }), { count: 0, total: 0 });
    lines = [];
  } else {
    const index = Number(button.closest('[data-line]').dataset.line);
    if (action === 'remove') lines.splice(index, 1);
    if (action === 'plus') lines[index].qty++;
    if (action === 'minus') lines[index].qty--;
    save(); updateCount(); renderBag();
    const row = $(`[data-line="${index}"]`, bagBody);
    const next = row && $(`[data-action="${action}"]:enabled`, row);
    (next || (row && $('.stepper button:enabled', row)) || $('[data-action="continue"], [data-action="order"]', bagBody)).focus();
    return;
  }
  save(); updateCount(); renderBag(); $('[data-action="continue"]', bagBody).focus();
});
$('#hero-price').textContent = rub(arc.price);
renderHero();
renderProducts();
updateCount();
