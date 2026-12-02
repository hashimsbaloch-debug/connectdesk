function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function button(label, action) {
  const node = element('button', label, 'secondary');
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function picker(label, values, current, update) {
  const field = element('label', label);
  const select = element('select');
  for (const value of values) select.add(new Option(value, value));
  select.value = current;
  select.addEventListener('change', () => update(select.value));
  field.append(select);
  return field;
}

const key = 'hashim-connectdesk-v1';
const statuses = ['Open', 'Pending', 'Resolved'];
const tickets = load(key, [
  {customer: 'Taylor Reed', subject: 'Update an invoice address', status: 'Open', replies: []},
  {customer: 'Morgan Lee', subject: 'Question about an order', status: 'Pending', replies: ['Asked for the order number.']}
]);
const list = document.querySelector('#tickets');
const filter = document.querySelector('#filter');

let selected = tickets[0];
const conversation = document.querySelector('#conversation');

function logEvent(ticket, text) {
  (ticket.history ??= []).push({text, at: new Date().toISOString()});
}

function activity(ticket) {
  const details = element('details', '', 'activity');
  details.append(element('summary', 'Ticket activity'));
  const list = element('ol');
  for (const event of [...(ticket.history ?? [])].reverse()) {
    const item = element('li', event.text);
    const time = element('time', new Date(event.at).toLocaleString());
    time.dateTime = event.at;
    item.append(time);
    list.append(item);
  }
  details.append(list.children.length ? list : element('p', 'Future replies and status changes will appear here.'));
  return details;
}

function render() {
  const totals = document.querySelector('#queue');
  totals.replaceChildren();
  for (const status of statuses) {
    const tile = button('', () => {
      filter.value = filter.value === status ? 'All' : status;
      render();
    });
    tile.setAttribute('aria-pressed', String(filter.value === status));
    tile.append(element('span', status), element('strong', String(tickets.filter(item => item.status === status).length)));
    totals.append(tile);
  }
  const query = document.querySelector('#find-ticket').value.trim().toLowerCase();
  const visible = tickets.filter(ticket => (filter.value === 'All' || ticket.status === filter.value) &&
    (ticket.customer + ' ' + ticket.subject).toLowerCase().includes(query));
  if (!visible.includes(selected)) selected = visible[0];
  list.replaceChildren();
  conversation.replaceChildren();
  for (const ticket of visible) {
    const row = button('', () => {
      selected = ticket;
      render();
      conversation.querySelector('h2').focus();
    });
    row.className = 'thread';
    row.setAttribute('aria-pressed', String(ticket === selected));
    row.append(element('strong', ticket.subject), element('small', ticket.customer + ' · ' + ticket.status));
    list.append(row);
  }
  if (!selected) {
    conversation.append(element('p', 'No tickets match these filters.'));
    return;
  }

  const ticket = selected;
  const heading = element('div', '', 'thread-head');
  const title = element('h2', ticket.subject);
  title.tabIndex = -1;
  heading.append(title, picker('Ticket status', statuses, ticket.status, status => {
    logEvent(ticket, ticket.status + ' → ' + status);
    ticket.status = status;
    commit();
  }));
  const messages = element('div', '', 'messages');
  function addMessage(author, body, direction) {
    const bubble = element('div', '', 'bubble ' + direction);
    bubble.append(element('small', author), element('p', body));
    messages.append(bubble);
  }
  addMessage(ticket.customer, ticket.subject, 'in');
  for (const reply of ticket.replies) addMessage('You', reply, 'out');
  const form = element('form');
  const label = element('label', 'Your reply');
  const input = element('textarea');
  input.required = true;
  input.maxLength = 500;
  label.append(input);
  form.append(label, element('button', 'Save reply'));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!input.value.trim()) return;
    ticket.replies.push(input.value.trim());
    logEvent(ticket, 'Reply saved');
    commit();
    conversation.querySelector('textarea').focus();
  });
  conversation.append(heading, messages, form, activity(ticket));
}

function commit() {
  save(key, tickets);
  render();
}

document.querySelector('#add').addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  const customer = fields.get('customer').trim();
  const subject = fields.get('subject').trim();
  if (!customer || !subject) return;
  tickets.unshift({customer, subject, status: 'Open', replies: []});
  selected = tickets[0];
  logEvent(selected, 'Ticket opened');
  document.querySelector('#new-ticket').open = false;
  filter.value = 'All';
  document.querySelector('#find-ticket').value = '';
  event.currentTarget.reset();
  commit();
});
document.querySelector('#find-ticket').addEventListener('input', render);
filter.addEventListener('change', render);
render();
