setEffect('mirror',true);
startVideo();requestAnimationFrame(paint);

const barMenu = $('bar-menu');
const barItems = $('bar-items');
const drinks = [
  { name: '生啤', english: 'Draft Beer', price: 7000 },
  { name: '科罗娜', english: 'Corona', price: 10000 },
  { name: '威士忌嗨棒', english: 'Whisky Highball', price: 12000 },
  { name: '莫吉托', english: 'Mojito', price: 14000 },
];
const quantities = drinks.map(() => 0);
const won = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' });

barItems.innerHTML = drinks.map((drink, index) => `
  <li class="bar-item">
    <div><strong>${drink.name}</strong><span>${drink.english}</span></div>
    <span class="bar-price">${won.format(drink.price)}</span>
    <div class="bar-quantity" role="group" aria-label="${drink.name}数量">
      <button type="button" data-drink="${index}" data-change="-1" aria-label="减少${drink.name}">−</button>
      <span data-count="${index}">0</span>
      <button type="button" data-drink="${index}" data-change="1" aria-label="添加${drink.name}">+</button>
    </div>
  </li>`).join('');

function updateBarOrder() {
  const total = drinks.reduce((sum, drink, index) => sum + drink.price * quantities[index], 0);
  quantities.forEach((quantity, index) => {
    barItems.querySelector(`[data-count="${index}"]`).textContent = quantity;
    barItems.querySelector(`[data-drink="${index}"][data-change="-1"]`).disabled = quantity === 0;
    barItems.querySelector(`[data-drink="${index}"][data-change="1"]`).disabled = quantity === 99;
  });
  $('bar-total').textContent = won.format(total);
  $('bar-order').disabled = total === 0;
}

$('bar-open').onclick = () => barMenu.showModal();
$('bar-close').onclick = () => barMenu.close();
barMenu.addEventListener('keydown', event => event.stopPropagation());
barMenu.addEventListener('pointerdown', event => event.stopPropagation());
barMenu.addEventListener('click', event => {
  event.stopPropagation();
  if (event.target === barMenu) barMenu.close();
});
barItems.addEventListener('click', event => {
  const button = event.target.closest('[data-drink]');
  if (!button) return;
  const index = Number(button.dataset.drink);
  quantities[index] = Math.max(0, Math.min(99, quantities[index] + Number(button.dataset.change)));
  $('bar-status').textContent = '';
  updateBarOrder();
});
$('bar-order').onclick = () => {
  const count = quantities.reduce((sum, quantity) => sum + quantity, 0);
  if (!count) return;
  $('bar-status').textContent = `模拟订单已确认 · ${count} 杯 · ${$('bar-total').textContent}`;
  quantities.fill(0);
  updateBarOrder();
  $('bar-close').focus();
};
updateBarOrder();



