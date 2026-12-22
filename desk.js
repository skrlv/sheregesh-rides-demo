(() => {
  'use strict';
  const desk = document.getElementById('desk');
  const routes = ['Верхние Верблюды', 'Гора Утуя', 'Мустаг'];
  const statuses = {new: 'Новая', pending: 'Ждём предоплату', confirmed: 'Подтверждена', rejected: 'Отклонена'};
  const icons = {
    reload: 'M20 10a8.1 8.1 0 1 0-.6 6M20 4v6h-6',
    close: 'm6 6 12 12M6 18 18 6',
    copy: 'M9 8h11v13H9zM5 16H4V3h11v1',
    check: 'm4 12 5 5L20 6'
  };
  const dateFormat = new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long'});
  const rubles = new Intl.NumberFormat('ru-RU');
  const money = value => rubles.format(value) + ' ₽';
  const dateLabel = date => dateFormat.format(new Date(date + 'T12:00'));
  const trip = o => dateLabel(o.date) + ' в ' + o.time;
  const due = value => value.slice(11, 16) + ' ' + dateLabel(value.slice(0, 10));
  const localTime = (hours = 0) => new Date(Date.now() + (7 + hours) * 3600000).toISOString().slice(0, 16);
  const plural = (n, one, few, many) => n + ' ' + (n % 100 >= 11 && n % 100 <= 14 ? many :
    n % 10 === 1 ? one : n % 10 >= 2 && n % 10 <= 4 ? few : many);
  const group = o => plural(o.guests, 'гость', 'гостя', 'гостей') + ' · ' +
    plural(o.machines, 'снегоход', 'снегохода', 'снегоходов');
  let selected;

  // Only static markup is inserted as HTML. All customer data stays in text nodes or values.
  desk.innerHTML = `
    <div class="ds-top">
      <div><div class="ds-demo">Демо · На этом устройстве</div>
      <h2 tabindex="-1" autofocus>Заявки <span></span></h2></div>
      <button class="ds-icon ds-refresh" aria-label="Обновить заявки" title="Обновить заявки"></button>
      <button class="ds-icon ds-close" aria-label="Закрыть" title="Закрыть"></button>
    </div>
    <div class="ds-empty" hidden><strong>Заявок пока нет</strong>
      <p>Выберите маршрут и оставьте тестовую заявку. Она появится здесь.</p>
    </div>
    <div class="ds-main">
      <div class="ds-list" role="group" aria-label="Заявки гостей"></div>
      <div class="ds-details">
        <select class="ds-switch" aria-label="Выбрать заявку"></select>
        <div class="ds-line"><span class="ds-id"></span><span class="ds-status" role="status"></span></div>
        <h3></h3>
        <div class="ds-trip"></div>
        <div class="ds-person"><strong></strong><span></span></div>
        <form class="ds-form" autocomplete="off">
          <div class="ds-fields">
            <label>Цена поездки, ₽<input name="total" type="number" min="1" step="1" inputmode="numeric" required placeholder="Сумма"></label>
            <label>Предоплата, ₽<input name="deposit" type="number" min="1" step="1" inputmode="numeric" required placeholder="Сумма"></label>
            <label class="ds-due">Внести до · Время Шерегеша<input name="deadline" type="datetime-local" required><span aria-hidden="true"></span></label>
          </div>
          <p class="ds-summary"></p>
          <div class="ds-actions">
            <button type="submit" class="ds-action ds-primary"></button>
            <button type="button" class="ds-action ds-reject">Отклонить</button>
            <button type="button" class="ds-action ds-reset">Вернуть в работу</button>
          </div>
        </form>
        <div class="ds-reply">
          <div class="ds-line">
            <strong>Ответ гостю</strong>
            <button class="ds-copy"></button>
          </div>
          <p></p>
        </div>
        <button class="ds-guest" type="button">Посмотреть глазами гостя ↗</button><div class="ds-note" role="status"></div>
      </div>
    </div>`;
  const $ = selector => desk.querySelector(selector);
  const form = $('.ds-form');
  const {total, deposit, deadline} = form.elements;
  const picker = $('.ds-switch');
  const copy = $('.ds-copy');
  const reply = $('.ds-reply p');
  const note = $('.ds-note');
  function icon(element, name, label = '') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', icons[name]);
    svg.append(path);
    element.replaceChildren(svg, label);
  }
  icon($('.ds-close'), 'close');
  icon($('.ds-refresh'), 'reload');

  function message(order) {
    const intro = order.name + ', здравствуйте! ';
    const details = 'Маршрут «' + routes[order.route] + '». Выезд ' + trip(order) + ' по местному времени. ';
    if (order.status === 'rejected') return intro + 'К сожалению, мы не сможем провести поездку по маршруту «' +
      routes[order.route] + '» ' + trip(order) + '. Подобрать другое время?';
    if (order.status === 'confirmed') return intro + 'Бронь ' + order.id + ' подтверждена. ' + details +
      (order.total > order.deposit ? 'К оплате осталось ' + money(order.total - order.deposit) + '.' : 'Поездка оплачена.');
    if (order.status === 'pending') return intro + details + 'Стоимость поездки ' + money(order.total) +
      '. Для подтверждения брони внесите ' + money(order.deposit) + ' до ' + due(order.deadline) + ' по времени Шерегеша.';
    return intro + 'Получили вашу заявку на ' + trip(order) + '. Маршрут «' + routes[order.route] +
      '». Проверим наличие снегоходов и сообщим стоимость.';
  }

  function render(id) {
    const orders = window.readOrders();
    const order = orders.find(item => item.id === id) || orders[0];
    selected = order?.id;
    $('h2 span').textContent = orders.length;
    $('.ds-main').hidden = !order;
    $('.ds-empty').hidden = !!order;
    note.textContent = '';
    if (!order) return;

    const list = $('.ds-list');
    list.replaceChildren();
    picker.replaceChildren();
    picker.hidden = orders.length < 2;
    for (const item of orders) {
      const row = document.createElement('button');
      const who = document.createElement('strong');
      const when = document.createElement('span');
      const status = document.createElement('span');
      who.textContent = item.name;
      when.textContent = trip(item);
      status.textContent = statuses[item.status];
      status.dataset.status = item.status;
      row.setAttribute('aria-pressed', String(item === order));
      row.append(who, when, status);
      row.onclick = () => render(item.id);
      list.append(row);
      picker.add(new Option(item.id + ' · ' + item.name + ' · ' + statuses[item.status], item.id, false, item === order));
    }
    scrollList();
    $('.ds-details').scrollTop = 0;
    $('.ds-id').textContent = order.id;
    $('.ds-status').textContent = statuses[order.status];
    $('.ds-status').dataset.status = order.status;
    $('h3').textContent = routes[order.route];
    $('.ds-trip').textContent = trip(order) + ' · ' + group(order);
    $('.ds-person strong').textContent = order.name;
    $('.ds-person span').textContent = order.contact;

    const fresh = order.status === 'new';
    const pending = order.status === 'pending';
    const confirmed = order.status === 'confirmed';
    $('.ds-fields').hidden = !fresh;
    for (const field of [total, deposit, deadline]) {
      field.disabled = !fresh;
      field.setCustomValidity('');
    }
    if (fresh) {
      total.value = order.total || order.estimate || '';
      deposit.value = order.deposit || '';
      deadline.max = order.date + 'T' + order.time;
      deadline.value = order.deadline || (localTime(2) < deadline.max ? localTime(2) : deadline.max);
      showDeadline();
    }
    const summary = $('.ds-summary');
    summary.hidden = !(pending || confirmed);
    if (pending || confirmed) {
      summary.textContent = 'Стоимость ' + money(order.total) + ' · ' +
        (confirmed ? 'Получено ' + money(order.deposit) + ' · Остаток ' + money(order.total - order.deposit) :
          'Предоплата ' + money(order.deposit) + ' до ' + due(order.deadline) + ' по времени Шерегеша');
    }
    $('.ds-primary').hidden = !(fresh || pending);
    $('.ds-primary').textContent = fresh ? 'Запросить предоплату' : 'Подтвердить бронь';
    $('.ds-reject').hidden = !(fresh || pending);
    $('.ds-reset').hidden = fresh;
    $('.ds-reset').textContent = pending ? 'Изменить условия' : 'Вернуть в работу';
    reply.textContent = message(order);
    icon(copy, 'copy', 'Копировать');
    note.textContent = 'Демо без отправки сообщений и приёма платежей';
    form.onsubmit = event => {
      event.preventDefault();
      if (pending) return change(order, 'confirmed');
      if (!fresh) return;
      if (deposit.valueAsNumber > total.valueAsNumber) deposit.setCustomValidity('Предоплата больше стоимости поездки.');
      if (deadline.value <= localTime()) deadline.setCustomValidity('Укажите срок в будущем по местному времени Шерегеша.');
      if (form.reportValidity()) change(order, 'pending', {
        total: total.valueAsNumber, deposit: deposit.valueAsNumber, deadline: deadline.value
      });
    };
    $('.ds-reject').onclick = () => change(order, 'rejected');
    $('.ds-reset').onclick = () => change(order, 'new');
  }

  function change(order, status, fields = {}) {
    const orders = window.readOrders();
    const index = orders.findIndex(item => item.id === order.id);
    if (index < 0 || orders[index].status !== order.status) {
      render(order.id);
      note.textContent = 'Заявка изменилась. Проверьте её ещё раз.';
      return;
    }
    orders[index] = {...orders[index], ...fields, status};
    window.saveOrders(orders);
    render(order.id);
  }

  function scrollList() {
    const list = $('.ds-list');
    const current = list.querySelector('[aria-pressed=true]');
    if (current) list.scrollTop = current.offsetTop - list.clientHeight / 2 + current.offsetHeight / 2;
  }
  function showDeadline() {
    $('.ds-due span').textContent = deadline.value ? due(deadline.value) : 'Выберите время';
  }
  form.oninput = () => {
    deposit.setCustomValidity('');
    deadline.setCustomValidity('');
    showDeadline();
  };
  copy.onclick = async () => {
    const text = reply.textContent;
    try {
      await navigator.clipboard.writeText(text);
      if (reply.textContent === text) icon(copy, 'check', 'Скопировано');
    } catch {
      if (reply.textContent !== text) return;
      const selection = window.getSelection();
      selection.selectAllChildren(reply);
      if (document.execCommand?.('copy')) {
        selection.removeAllRanges();
        icon(copy, 'check', 'Скопировано');
      } else note.textContent = 'Текст выделен. Скопируйте его через меню устройства.';
    }
  };
  $('.ds-guest').onclick=()=>{desk.close();document.dispatchEvent(new CustomEvent('view-ticket',{detail:selected}))};
  picker.onchange = () => render(picker.value);
  $('.ds-refresh').onclick = () => {
    render(selected);
    note.textContent = 'Список обновлён';
  };
  $('.ds-close').onclick = () => desk.close();
  desk.addEventListener('click', event => {
    if (event.target !== desk) return;
    const box = desk.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) desk.close();
  });
  window.openDesk = id => {
    render(id);
    if (!desk.open) desk.showModal();
    desk.scrollTop = 0;
    scrollList();
  };
})();
