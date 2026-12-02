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

function render() {
  list.replaceChildren();
  const visible = tickets.filter(ticket => filter.value === 'All' || ticket.status === filter.value);
  if (!visible.length) list.append(element('p', 'No tickets match this status.'));
  for (const ticket of visible) {
    const card = element('article', '', 'card');
    card.append(element('h2', ticket.subject), element('p', ticket.customer),
      picker('Ticket status', statuses, ticket.status, status => {
        ticket.status = status;
        commit();
      }));
    for (const reply of ticket.replies) card.append(element('p', reply, 'item'));
    const form = element('form', '', 'summary');
    const label = element('label', 'Reply');
    const input = element('input');
    input.required = true;
    input.maxLength = 500;
    label.append(input);
    form.append(label, element('button', 'Save reply'));
    form.addEventListener('submit', event => {
      event.preventDefault();
      const reply = input.value.trim();
      if (!reply) return;
      ticket.replies.push(reply);
      commit();
    });
    card.append(form);
    list.append(card);
  }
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
  filter.value = 'All';
  event.currentTarget.reset();
  commit();
});
filter.addEventListener('change', render);
render();
