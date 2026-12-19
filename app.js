import { icon } from './icons.js'

const select = selector => document.querySelector(selector)
const content = select('#content')
const dialog = select('dialog')
const modal = select('#modalBody')
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 })
const rub = kopecks => money.format(kopecks / 100)
const stages = ['Заявка принята', 'Подбор товаров', 'Согласование', 'Заказ оформлен']
const scenarios = [
  { stage: 0, title: 'Заявка принята', heading: 'Проверяем список товаров',
    text: 'Затем подберём товары поставщиков и уточним цены. Пока от вас ничего не требуется.' },
  { stage: 1, title: 'В подборе',
    text: 'Уточняем цену и срок отгрузки тройника DN160/110. Пока от вас ничего не требуется.' },
  { stage: 2, title: 'На согласовании', heading: 'Проверьте предложение',
    text: 'Для тройника DN160/110 нет предложения. Вы можете согласовать 9 позиций без него.',
    action: 'Согласовать 9 позиций' },
  { stage: 3, title: 'Заказ оформлен', heading: 'Согласовано 9 позиций',
    text: 'После оплаты начнём готовить товары к отгрузке. Счёт учебный, переводить деньги не нужно.',
    action: 'Показать этап после оплаты' },
  { stage: 3, paid: true, title: 'Заказ оформлен', heading: 'Готовим товары к отгрузке',
    text: 'Оплата получена. Первые 7 позиций отгрузим через 2–3 рабочих дня после оплаты, ещё 2 — через 5–7.' },
]
const photos = ['long', 'short', 'elbow45', 'elbow87', 'tee', 'coupler', 'cap', 'wide', 'valve']

// Values from the fixture are inserted only as text, never as markup.
function escapeText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

let order
let current = scenarios[1]
let filter = 'all'
let noticeTimer

document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon))

function notify(message) {
  clearTimeout(noticeTimer)
  select('#notice').textContent = message
  noticeTimer = setTimeout(() => select('#notice').textContent = '', 2600)
}

function openDialog(title, body) {
  select('#dialogTitle').textContent = title
  modal.innerHTML = body
  dialog.showModal()
}

function details() {
  const payer = order.payer
  const fields = [
    ['Плательщик', payer.name], ['ИНН', payer.inn], ['КПП', payer.kpp],
    ['Адрес', payer.address], ['Эл. почта', payer.email],
  ]
  return '<dl>' + fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeText(value)}</dd></div>`).join('') + '</dl>'
}

function showScenarios() {
  const options = scenarios.map((scenario, index) => {
    const label = scenario.paid ? 'Заказ оформлен · оплачено' : stages[scenario.stage]
    return `<button data-scenario="${index}" aria-pressed="${scenario === current}">
      <span>${label}${index === 1 ? '<small>Исходная заявка</small>' : ''}</span>
      ${scenario === current ? icon('check') : ''}
    </button>`
  })
  openDialog('Демо-сценарий', `<p>Выберите состояние заявки. После обновления страницы откроются исходные данные.</p>
    <div class="options">${options.join('')}</div>`)
}

function changeScenario(index) {
  current = scenarios[index]
  filter = 'all'
  dialog.close()
  render()
  select('h1').focus({ preventScroll: true })
}

function progress(matched) {
  const heading = current.heading ?? `Подобрано ${matched} из ${order.items.length} позиций`
  const steps = stages.map((label, i) => {
    const done = i < current.stage || current.paid
    const active = i === current.stage && !current.paid
    return `<li class="${done ? 'done' : active ? 'active' : ''}" ${active ? 'aria-current="step"' : ''}>
      <span>${done ? icon('check') : i + 1}</span>${label}</li>`
  })
  return `<section class="card progress" aria-label="Ход заявки">
    <ol>${steps.join('')}</ol>
    <div class="update">
      <img src="assets/box.png" alt="">
      <div><h2>${heading}</h2><p>${current.text}</p>
      ${current.action ? `<button id="advance">${current.action} ${icon('arrow')}</button>` : ''}</div>
    </div>
  </section>`
}

function download() {
  return `<a class="primary" href="invoice-demo.pdf" download="invoice-demo.pdf">
    ${icon('download')}${current.paid ? 'Скачать исходный счёт' : 'Скачать счёт'}<span>PDF</span></a>`
}

function summary(matched, total) {
  const preliminary = current.stage === 1
  const note = preliminary ? `В счёте ${matched} позиций. После подбора последней позиции сумма может измениться.`
    : current.paid ? 'В исходном PDF указан статус на момент выставления счёта.'
    : 'В счёте 9 позиций. Тройник DN160/110 исключён из суммы.'
  return `<section class="card summary" aria-label="Сумма и оплата">
    <div class="bill"><h2>${preliminary ? 'Предварительная сумма' : 'Сумма заказа'}</h2>
    ${matched ? `<span class="badge ${current.paid ? 'green' : 'amber'}">${current.paid ? 'Оплачено' : 'Не оплачено'}</span>` : ''}</div>
    <strong>${matched ? rub(total) : 'Ждём расчёта'}</strong>
    <p>${matched ? note : 'Как только появятся предложения, здесь будет сумма по подобранным товарам.'}</p>
    ${matched ? download() : '<span class="unavailable">Счёт ещё не выставлен</span>'}
  </section>`
}

function row(item) {
  const matched = current.stage > 0 && item.status === 'matched'
  const eta = matched && item.shippingEta?.replace(' после оплаты', '').replace('-', '–')
  const waiting = current.stage === 0 ? 'Ожидает обработки' : current.stage === 1 ? 'Ожидает подбора' : 'Без предложения'
  const offer = matched
    ? `${escapeText(item.supplierName)}<small>${escapeText(item.supplierSku)}</small>`
    : `<span class="waiting">${icon('clock')}${waiting}</span><small>Не входит в сумму</small>`
  const photo = matched ? `<img alt="" src="assets/${photos[item.id - 1]}.png">` : icon('layers')
  return `<tr>
    <th scope="row"><div class="product"><span class="photo">${photo}</span>${escapeText(item.clientName)}</div></th>
    <td class="offer"><span class="connector">${icon('arrow')}</span>${offer}</td>
    <td data-label="Количество">${escapeText(item.quantity)} ${escapeText(item.unit)}</td>
    <td data-label="Цена за шт.">${matched ? rub(item.unitPriceKopecks) : '—'}</td>
    <td data-label="Сумма" class="lineTotal">${matched ? rub(item.lineTotalKopecks) : '—'}</td>
    <td data-label="Отгрузка после оплаты" class="eta">${escapeText(eta || 'Уточняется')}</td>
  </tr>`
}

function visibleRows() {
  return order.items.filter(item => {
    const matched = current.stage > 0 && item.status === 'matched'
    return filter === 'all' || (filter === 'matched' ? matched : !matched)
  }).map(row).join('')
}

function positions(matched) {
  const pending = order.items.length - matched
  const tabs = [['all', 'Все', order.items.length], ['matched', 'Подобрано', matched],
    ['pending', current.stage > 1 ? 'Без предложения' : 'В ожидании', pending]]
  return `<section class="card items">
    <div class="tools"><h2>Состав заявки</h2>
      <div class="filters" role="group" aria-label="Отбор позиций">
        ${tabs.map(([key, label, count]) => `<button data-filter="${key}" aria-pressed="${filter === key}" ${count ? '' : 'disabled'}>
          ${label} <span>${count}</span></button>`).join('')}
      </div>
    </div>
    <table aria-label="Товары в заявке">
      <thead><tr><th>Вы запросили</th><th>Предложение поставщика</th><th>Кол-во</th>
        <th>Цена за шт.</th><th>Сумма</th><th>Отгрузка<small>после оплаты</small></th></tr></thead>
      <tbody>${visibleRows()}</tbody>
    </table>
  </section>`
}

function render() {
  const matched = current.stage ? order.items.filter(item => item.status === 'matched') : []
  const total = matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0)
  const docs = location.hash === '#documents'
  const list = location.hash === '#orders'
  const isOrder = !docs && !list
  select('#docsLink').classList.toggle('selected', docs)
  select('#ordersLink').classList.toggle('selected', !docs)
  select('h1').textContent = docs ? 'Документы' : list ? 'Мои заявки' : `Заявка №${order.number}`
  document.title = select('h1').textContent + ' · Снабис'
  select('#copy').hidden = select('#status').hidden = !isOrder
  select('#status').textContent = current.title
  if (docs || list) {
    const title = list ? `Заявка №${order.number}` : matched.length ? `Счёт №${order.invoice.number}` : 'Счёт ещё не выставлен'
    const text = list ? `${current.title} · ${order.items.length} позиций` : `Заявка №${order.number} · ${order.payer.name}`
    content.innerHTML = `<section class="card listing">
      <div><h2>${escapeText(title)}</h2><p>${escapeText(text)}</p>
      ${docs && current.paid ? '<p>Исходный документ со статусом до оплаты.</p>' : ''}</div>
      <a class="return" href="#order">К заявке ${icon('right')}</a>
      ${docs && matched.length ? download() : ''}</section>`
    return
  }
  content.innerHTML = `<div class="overview">${progress(matched.length)}${summary(matched.length, total)}</div>
    ${positions(matched.length)}
    <section class="card payer"><h2>Реквизиты покупателя</h2>${details()}</section>`
}

function start() {
  select('#buyer').textContent = order.payer.name
  select('#profile').onclick = () => openDialog('Реквизиты покупателя', details())
  select('#demo').onclick = showScenarios
  select('#close').onclick = () => dialog.close()
  select('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(order.number)
      notify('Номер заявки скопирован')
    } catch {
      openDialog('Номер заявки', `<p>${escapeText(order.number)}</p>`)
    }
  }
  modal.onclick = event => {
    const option = event.target.closest('[data-scenario]')
    if (option) changeScenario(Number(option.dataset.scenario))
  }
  content.onclick = event => {
    if (event.target.closest('#advance')) changeScenario(current.stage + 1)
    const button = event.target.closest('[data-filter]')
    if (!button) return
    filter = button.dataset.filter
    document.querySelectorAll('[data-filter]').forEach(el => el.setAttribute('aria-pressed', el === button))
    select('tbody').innerHTML = visibleRows()
  }
  window.addEventListener('hashchange', () => {
    filter = 'all'
    render()
    window.scrollTo(0, 0)
  })
  render()
}

try {
  const response = await fetch('order.json')
  if (!response.ok) throw new Error('Order unavailable')
  order = await response.json()
  start()
} catch (error) {
  console.error(error)
  content.innerHTML = '<p>Не удалось загрузить заявку. <a href="">Повторить</a></p>'
}
