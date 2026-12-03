'use strict';

const films = [
  { id: 'night', title: 'Ночной маршрут', meta: 'Неонуар · 104 мин', summary: 'Машинист находит на конечной запись завтрашнего рейса.', age: '16+', price: 650 },
  { id: 'tide', title: 'Линия прилива', meta: 'Драма · 92 мин', summary: 'Две сестры возвращаются в дом, который море отрезает от берега.', age: '12+', price: 550 },
  { id: 'window', title: 'Южное окно', meta: 'Мелодрама · 98 мин', summary: 'Соседи начинают переписку через окна пустого дома напротив.', age: '16+', price: 600 },
];
const days = [
  { date: 5, label: 'Сб', times: [['18:40','21:15'],['12:20','16:35'],['14:25']] },
  { date: 6, label: 'Вс', times: [['16:30','20:50'],['12:00','18:35'],['14:05']] },
  { date: 7, label: 'Пн', times: [['19:30'],['17:35'],['21:40']] },
  { date: 8, label: 'Вт', times: [['20:10'],['18:05'],['14:00','22:20']] },
  { date: 9, label: 'Ср', times: [['17:40','20:15'],['12:50'],['15:40']] },
];
const rows = ['A','B','C','D','E','F'];
const seatIds = rows.flatMap(row => Array.from({ length: 8 }, (_, i) => `${row}${i + 1}`));
const occupiedPatterns = [
  [1, 2, 10, 11, 12, 19, 20, 26, 29, 34, 41],
  [3, 5, 6, 9, 15, 21, 22, 23, 27, 35, 40, 44, 45, 46],
  [0, 3, 9, 14, 17, 18, 30, 34, 42],
  [2, 3, 8, 11, 15, 17, 22, 26, 27, 33, 39, 43],
  [0, 4, 5, 13, 16, 20, 23, 28, 29, 31, 35, 37, 45],
];
const state = { day: 0, film: 0, session: 0, seats: new Set() };
const $ = id => document.getElementById(id);
const money = number => `${new Intl.NumberFormat('ru-RU').format(number)} ₽`;
const dateText = () => `${days[state.day].date} декабря 2026`;
const timeText = () => days[state.day].times[state.film][state.session];
const seatText = () => seatIds.filter(id => state.seats.has(id)).join(', ');
const fullSeatText = () => rows.flatMap(row => {
  const numbers = seatIds.filter(id => id.startsWith(row) && state.seats.has(id)).map(id => id.slice(1));
  return numbers.length ? [`ряд ${row}, ${numbers.length === 1 ? 'место' : 'места'} ${numbers.join(', ')}`] : [];
}).join(' · ');
const total = () => state.seats.size * films[state.film].price;

$('days').innerHTML = days.map(({ date, label }, i) => `<button type="button" class="day" data-day="${i}" aria-label="${date} декабря, ${['суббота','воскресенье','понедельник','вторник','среда'][i]}" aria-pressed="false"><strong>${date}</strong><span>${label}</span></button>`).join('');

function renderFilms() {
  $('films').innerHTML = films.map(({ id, title, meta, summary, age }, i) => `<article class="film${i === state.film ? ' active' : ''}">
    <div class="poster"><img loading="lazy" src="${id}.svg" alt=""><span class="age">${age}</span></div>
    <div class="film-body"><h3>${title}</h3><p>${meta}</p><p class="film-summary">${summary}</p><div class="times" role="group" aria-label="Сеансы фильма «${title}»">${days[state.day].times[i].map((time, j) => `<button type="button" class="time" data-film="${i}" data-session="${j}" aria-pressed="${i === state.film && j === state.session}">${time}</button>`).join('')}</div></div>
  </article>`).join('');
}

function renderSeats() {
  const offset = (state.day * 7 + state.film * 3 + state.session * 5) % seatIds.length;
  const pattern = occupiedPatterns[(state.day + state.film * 2 + state.session) % occupiedPatterns.length];
  const occupied = new Set(pattern.map(index => seatIds[(index + offset) % seatIds.length]));
  $('availability').textContent = `Свободно: ${seatIds.length - occupied.size} из ${seatIds.length}`;
  $('seats').innerHTML = rows.map(row => `<div class="seat-row"><span class="row-label" aria-hidden="true">${row}</span>${seatIds.filter(id => id.startsWith(row)).map(id => {
    const number = id.slice(1);
    const taken = occupied.has(id);
    return `<button type="button" class="seat" data-seat="${id}" aria-label="Ряд ${row}, место ${number}${taken ? ', занято' : ''}" ${taken ? 'disabled' : 'aria-pressed="false"'}>${taken ? '×' : number}</button>`;
  }).join('')}<span class="row-label" aria-hidden="true">${row}</span></div>`).join('');
}

function renderOrder() {
  const film = films[state.film];
  $('order-title').textContent = film.title;
  $('order-session').textContent = `${dateText()} · ${timeText()}`;
  $('unit-price').textContent = money(film.price);
  $('order-seats').textContent = seatText() || 'Не выбраны';
  $('total').textContent = money(total());
  $('ticket-open').disabled = !state.seats.size;
}

function updateSelection({ day = state.day, film = state.film, session = state.session } = {}) {
  const dayChanged = day !== state.day;
  if (dayChanged || film !== state.film || session !== state.session) state.seats.clear();
  Object.assign(state, { day, film, session });
  $('days').querySelectorAll('.day').forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.day) === day));
  if (dayChanged || !$('films').children.length) renderFilms();
  else $('films').querySelectorAll('.time').forEach(button => {
    const selected = Number(button.dataset.film) === film && Number(button.dataset.session) === session;
    button.setAttribute('aria-pressed', selected);
    if (Number(button.dataset.session) === 0) button.closest('.film').classList.toggle('active', Number(button.dataset.film) === film);
  });
  renderSeats();
  renderOrder();
}

$('days').addEventListener('click', event => {
  const button = event.target.closest('.day');
  if (button && Number(button.dataset.day) !== state.day) updateSelection({ day: Number(button.dataset.day), session: 0 });
});
$('films').addEventListener('click', event => {
  const button = event.target.closest('.time');
  if (!button) return;
  const film = Number(button.dataset.film);
  const session = Number(button.dataset.session);
  if (film !== state.film || session !== state.session) updateSelection({ film, session });
});
$('seats').addEventListener('click', event => {
  const button = event.target.closest('.seat:not(:disabled)');
  if (!button) return;
  const id = button.dataset.seat;
  if (state.seats.has(id)) state.seats.delete(id);
  else state.seats.add(id);
  button.setAttribute('aria-pressed', state.seats.has(id));
  renderOrder();
});
$('ticket-open').addEventListener('click', () => {
  if (!state.seats.size) return;
  const { id, title } = films[state.film];
  $('ticket-title').textContent = title;
  $('ticket-poster').src = `${id}.svg`;
  $('ticket-date').textContent = dateText();
  $('ticket-time').textContent = timeText();
  $('ticket-seats').textContent = fullSeatText();
  $('ticket-price').textContent = money(total());
  $('ticket').showModal();
});
$('ticket').querySelector('.ticket-print').addEventListener('click', () => window.print());
$('ticket').querySelector('.ticket-close').addEventListener('click', () => $('ticket').close());
$('ticket').addEventListener('click', event => { if (event.target === $('ticket')) $('ticket').close(); });
$('ticket').addEventListener('close', () => $('ticket-open').focus({ preventScroll: true }));
updateSelection();
