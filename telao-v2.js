(function () {
  const channel = typeof BroadcastChannel === 'function'
    ? new BroadcastChannel('omterra-v2-cs-display')
    : null;
  const crateWindow = document.getElementById('crateWindow');
  const track = document.getElementById('crateTrack');
  const heading = document.getElementById('displayHeading');
  const displayMessage = document.getElementById('displayMessage');
  const connectionStatus = document.getElementById('connectionStatus');
  const resultLabel = document.getElementById('resultLabel');
  const resultNumber = document.getElementById('resultNumber');
  const screenHint = document.getElementById('screenHint');
  const spinProgress = document.getElementById('spinProgress');
  const targetIndex = 36;
  const cellCount = 48;
  const drawQueue = [];
  let animating = false;
  let lastNumber = null;
  let available = [];
  let winnerCell = null;
  let resizePending = false;
  let resizeTimer = null;

  function createCell(number, winner) {
    const cell = document.createElement('div');
    cell.className = 'crate-cell' + (winner ? ' is-winner' : '');
    cell.textContent = String(number).padStart(3, '0');
    return cell;
  }

  function validNumbers(numbers) {
    return Array.isArray(numbers) &&
      numbers.every(number => Number.isInteger(number) && number >= 1 && number <= 850);
  }

  function currentTrackOffset() {
    const transform = window.getComputedStyle(track).transform;
    if (transform === 'none') return 0;
    const values = transform.slice(transform.indexOf('(') + 1, -1).split(',');
    const index = transform.startsWith('matrix3d(') ? 12 : 4;
    return Number(values[index]) || 0;
  }

  function centerTarget(target, duration, complete, onStart) {
    const windowRect = crateWindow.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const markerCenter = windowRect.left + crateWindow.clientLeft + crateWindow.clientWidth / 2;
    const targetCenter = targetRect.left + targetRect.width / 2;
    const currentOffset = currentTrackOffset();
    const offset = currentOffset + markerCenter - targetCenter;
    void track.offsetHeight;

    if (!duration) {
      track.style.transition = 'none';
      track.style.transform = 'translateX(' + offset + 'px)';
      if (complete) window.setTimeout(complete, 120);
      return;
    }

    requestAnimationFrame(() => requestAnimationFrame(() => {
      track.style.transition = 'transform ' + duration + 'ms cubic-bezier(.08, .78, .08, 1)';
      track.style.transform = 'translateX(' + offset + 'px)';
      if (onStart) onStart(currentOffset, offset);
      if (complete) window.setTimeout(complete, duration + 120);
    }));
  }

  function burstConfetti(target) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const previousLayer = crateWindow.querySelector('.confetti-layer');
    if (previousLayer) previousLayer.remove();
    const layer = document.createElement('div');
    const targetRect = target.getBoundingClientRect();
    const windowRect = crateWindow.getBoundingClientRect();
    const x = targetRect.left - windowRect.left + targetRect.width / 2;
    const y = targetRect.top - windowRect.top + targetRect.height / 2;
    const colors = ['#39d76c', '#c7a0f4', '#ffffff', '#8a36d2', '#f4d779'];
    layer.className = 'confetti-layer';
    crateWindow.appendChild(layer);

    for (let index = 0; index < 30; index++) {
      const piece = document.createElement('i');
      const angle = Math.PI * 2 * index / 30 + Math.random() * 0.2;
      const distance = 55 + Math.random() * 125;
      piece.className = 'confetti-piece';
      piece.style.setProperty('--x', x + 'px');
      piece.style.setProperty('--y', y + 'px');
      piece.style.setProperty('--dx', Math.cos(angle) * distance + 'px');
      piece.style.setProperty('--dy', Math.sin(angle) * distance + 'px');
      piece.style.setProperty('--spin', 240 + Math.random() * 600 + 'deg');
      piece.style.setProperty('--delay', Math.random() * 0.12 + 's');
      piece.style.setProperty('--color', colors[index % colors.length]);
      layer.appendChild(piece);
    }
    window.setTimeout(() => layer.remove(), 1700);
  }

  function renderAvailable(numbers) {
    document.body.classList.remove('has-winner', 'is-spinning');
    document.body.classList.add('is-idle');
    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
    track.replaceChildren();
    if (!numbers.length) {
      document.body.classList.remove('is-idle');
      track.appendChild(createCell('FIM', false));
      heading.textContent = 'Todos os números já foram sorteados';
      displayMessage.textContent = 'O sorteio foi concluído.';
      resultLabel.textContent = 'SORTEIO FINALIZADO';
      resultNumber.textContent = '✓';
      screenHint.textContent = 'Não há mais números disponíveis.';
      return;
    }

    numbers.slice(0, 8).forEach(number => track.appendChild(createCell(number, false)));
    heading.textContent = 'Aguardando o próximo sorteio';
    displayMessage.textContent = 'Prepare-se para a abertura da próxima caixa.';
    if (lastNumber === null) {
      resultLabel.textContent = 'PRÓXIMO NÚMERO';
      resultNumber.textContent = '???';
    }
    screenHint.textContent = 'O resultado será revelado aqui no telão.';
  }

  function renderStaticWinner(number) {
    const decoys = available.filter(candidate => candidate !== number);
    document.body.classList.remove('is-idle', 'is-spinning');
    document.body.classList.add('has-winner');
    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
    track.replaceChildren();
    let targetCell;

    for (let index = 0; index < cellCount; index++) {
      const isWinner = index === targetIndex;
      const candidate = isWinner || !decoys.length
        ? number
        : decoys[Math.floor(Math.random() * decoys.length)];
      const cell = createCell(candidate, isWinner);
      if (isWinner) targetCell = cell;
      track.appendChild(cell);
    }

    winnerCell = targetCell;
    heading.textContent = 'Último número sorteado';
    displayMessage.textContent = 'O próximo resultado será revelado em instantes.';
    resultLabel.textContent = 'ÚLTIMO VENCEDOR';
    resultNumber.textContent = '#' + String(number).padStart(3, '0');
    screenHint.textContent = 'Aguarde a próxima abertura.';
    centerTarget(targetCell, 0);
  }

  function finishDraw(number, target) {
    lastNumber = number;
    animating = false;
    winnerCell = target;
    document.body.classList.remove('is-spinning', 'is-idle');
    document.body.classList.add('has-winner');
    target.classList.add('is-winner');
    heading.textContent = 'Número sorteado';
    displayMessage.textContent = 'A caixa revelou o número vencedor.';
    resultLabel.textContent = 'VENCEDOR';
    resultNumber.textContent = '#' + String(number).padStart(3, '0');
    screenHint.textContent = 'O resultado foi confirmado pelo painel.';
    burstConfetti(target);
    channel.postMessage({ type: 'animation-complete', winner: number });
    processDrawQueue();
    if (!animating && !drawQueue.length) {
      connectionStatus.textContent = 'Conectado ao painel';
    }
    if (!animating && resizePending) {
      resizePending = false;
      centerTarget(target, 0);
    }
  }

  function processDrawQueue() {
    if (animating || !drawQueue.length) return;
    const draw = drawQueue.shift();
    const winner = draw.winner;
    const decoys = draw.decoys.filter(number => number !== winner);
    animating = true;
    document.body.classList.remove('has-winner', 'is-idle');
    document.body.classList.add('is-spinning');
    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
    track.replaceChildren();
    let target;

    for (let index = 0; index < cellCount; index++) {
      const isWinner = index === targetIndex;
      const number = isWinner || !decoys.length
        ? winner
        : decoys[Math.floor(Math.random() * decoys.length)];
      const cell = createCell(number, false);
      if (isWinner) target = cell;
      track.appendChild(cell);
    }

    heading.textContent = 'Caixas em movimento!';
    displayMessage.textContent = 'Acompanhe a abertura até o número parar no marcador.';
    resultLabel.textContent = 'REVELANDO O NÚMERO';
    resultNumber.textContent = '—';
    screenHint.textContent = 'Acompanhe a abertura até o resultado ser revelado.';
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 180 : 6800;
    spinProgress.style.setProperty('--spin-duration', duration + 'ms');
    centerTarget(
      target,
      duration,
      () => finishDraw(winner, target),
      () => channel.postMessage({ type: 'animation-start', duration })
    );
  }

  if (!channel) {
    connectionStatus.textContent = 'Este navegador não suporta a tela compartilhada';
    heading.textContent = 'Não foi possível conectar';
    displayMessage.textContent = 'Abra o telão em um navegador com suporte à comunicação entre janelas.';
    return;
  }

  function handleResize() {
    if (animating) resizePending = true;
    else if (winnerCell) {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => centerTarget(winnerCell, 0), 75);
    }
  }

  window.addEventListener('resize', handleResize);
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(handleResize).observe(crateWindow);
  }

  channel.addEventListener('message', event => {
    const data = event.data || {};
    if (data.type === 'ping') {
      channel.postMessage({ type: 'ready' });
    } else if (data.type === 'state' && validNumbers(data.available)) {
      available = data.available.slice();
      lastNumber = Number.isInteger(data.lastNumber) ? data.lastNumber : null;
      if (!animating && !drawQueue.length) connectionStatus.textContent = 'Conectado ao painel';
      if (!animating && !drawQueue.length) {
        if (lastNumber === null) renderAvailable(available);
        else renderStaticWinner(lastNumber);
      }
    } else if (
      data.type === 'draw' &&
      Number.isInteger(data.winner) &&
      data.winner >= 1 &&
      data.winner <= 850 &&
      validNumbers(data.decoys)
    ) {
      drawQueue.push({ winner: data.winner, decoys: data.decoys });
      connectionStatus.textContent = 'Sorteio em andamento';
      processDrawQueue();
    }
  });

  connectionStatus.textContent = 'Aguardando o painel';
  channel.postMessage({ type: 'ready' });
})();
